import { NextRequest, NextResponse } from "next/server";
import { isValidPhoneNumber } from "libphonenumber-js/min";
import { catalog } from "@/lib/catalog";
import { loadRates } from "@/lib/fx";
import { validatePromoCode } from "@/lib/promo-codes";
import { createWaylPaymentLink, isWaylMockMode } from "@/lib/payments/wayl";
import { newOrderRef, orderStore } from "@/lib/orders/store";
import { sendMetaPurchaseEvent } from "@/lib/analytics/meta-capi";
import { VISITOR_COOKIE } from "@/lib/analytics/visitor-cookie";
import { getPreorderLink, isLinkOpen, recordOrdered } from "@/lib/preorder/store";
import { quoteOffer } from "@/lib/preorder/quote";
import { FAILED_STATUSES } from "@/lib/admin/queries-shared";

interface Input { code?: string; size?: string; qty?: number; name?: string; phone?: string; city?: string; address?: string; locale?: string }

/** Places the order for a private pre-order link. Everything that matters (product, price, discount, deposit, how
 * many) comes from the saved link on the server. The page can only choose a size, a quantity and its own details.
 * A link takes one order. With a deposit the customer is sent to Wayl to pay it; without one the order is pay on delivery. */
export async function POST(request: NextRequest) {
  await loadRates();
  let input: Input;
  try { input = (await request.json()) as Input; } catch { return NextResponse.json({ error: "invalid" }, { status: 400 }); }

  const got = input.code ? await getPreorderLink(String(input.code)).catch(() => null) : null;
  if (!got || got.closed || !isLinkOpen(got.link)) return NextResponse.json({ error: "closed" }, { status: 410 });
  const link = got.link;
  // A link takes one order. The one exception: an earlier try whose deposit was never paid (the customer left the
  // payment page). Then they may try again, without the discount code (it was already counted on the first try).
  let retry = false;
  if (got.ordered) {
    const prior = await Promise.all(got.orderRefs.map((r) => orderStore.get(r).catch(() => undefined)));
    // Only a try that is still just "Created" (nothing paid, nothing in progress) or that failed can be retried.
    const settled = got.orderRefs.length === 0 || prior.some((o) => !o || !(o.status === "Created" || (FAILED_STATUSES as readonly string[]).includes(o.status)));
    if (settled) return NextResponse.json({ error: "used" }, { status: 409 });
    retry = true;
  }
  if (!retry && link.promo && !(await validatePromoCode(link.promo))) return NextResponse.json({ error: "used" }, { status: 409 });

  const product = await catalog.getProduct(link.productSlug).catch(() => undefined);
  if (!product || product.giftCard) return NextResponse.json({ error: "closed" }, { status: 410 });
  const sizes = product.variants.filter((v) => v.stock > 0);
  const variant = sizes.length ? product.variants.find((v) => v.size === input.size) : undefined;
  const qty = Math.max(1, Math.min(link.maxQty, Math.floor(Number(input.qty) || 1)));
  if (!variant || variant.stock < qty) return NextResponse.json({ error: "stock" }, { status: 409 });

  const name = String(input.name ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  const phone = String(input.phone ?? "").trim().slice(0, 30);
  const city = String(input.city ?? "").trim().slice(0, 60);
  const address = String(input.address ?? "").trim().slice(0, 200);
  if (!name || !city || !address || !isValidPhoneNumber(phone, "IQ")) return NextResponse.json({ error: "details" }, { status: 400 });
  const parts = name.split(" ");
  const firstName = parts[0];
  const lastName = parts.length > 1 ? parts[parts.length - 1] : "-";
  const middleName = parts.length > 2 ? parts.slice(1, -1).join(" ") : "-";

  const locale = ["en", "ar", "ku"].includes(input.locale ?? "") ? (input.locale as string) : link.lang;
  const q = quoteOffer({ unit: product.price.amount, qty, discount: link.discount, depositPct: link.deposit });
  const ref = newOrderRef();
  const origin = request.nextUrl.origin;
  const confirmationUrl = `${origin}/${locale}/checkout/confirmation?ref=${ref}`;
  const mockCheckoutUrl = `${origin}/${locale}/pay-mock?ref=${ref}`;
  const webhookUrl = origin.startsWith("https://") ? `${origin}/api/webhooks/wayl` : undefined;
  const withDeposit = q.deposit > 0;

  let waylLink: Awaited<ReturnType<typeof createWaylPaymentLink>> | undefined;
  if (withDeposit) {
    try {
      waylLink = await createWaylPaymentLink(
        {
          referenceId: ref,
          total: q.deposit,
          lineItems: [{ label: `Deposit ${link.deposit}% - ${product.title.en} ${variant.size} x${qty}`, amount: q.deposit, type: "increase" }],
          redirectionUrl: confirmationUrl,
          webhookUrl,
          customParameter: JSON.stringify({ locale, preorder: link.code }),
        },
        mockCheckoutUrl,
      );
    } catch (err) {
      console.error("[preorder] Wayl link creation failed:", err);
      return NextResponse.json({ error: "payment-init" }, { status: 502 });
    }
  }

  const note = withDeposit
    ? `PRIVATE PRE-ORDER. Deposit ${q.deposit.toLocaleString("en-US")} IQD paid now through Wayl. ${q.rest.toLocaleString("en-US")} IQD due on delivery.`
    : `PRIVATE PRE-ORDER. Pay on delivery: ${q.total.toLocaleString("en-US")} IQD.`;
  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || undefined;
  const userAgent = request.headers.get("user-agent") ?? undefined;

  await orderStore.create({
    ref,
    createdAt: new Date().toISOString(),
    locale,
    status: withDeposit ? "Created" : "CashOnDelivery",
    waylLinkId: waylLink?.id,
    paymentMethod: withDeposit ? null : "CashOnDelivery",
    mock: waylLink?.mock ?? false,
    customer: { firstName, middleName, lastName, phone, country: "IQ", landmark: address, city, governorate: city, notes: note },
    lines: [{ productSlug: product.slug, title: product.title.en, size: variant.size, qty, unitAmount: product.price.amount }],
    totals: { subtotal: q.subtotal, discount: q.discount, shipping: q.shipping, total: q.total, ...(withDeposit ? { deposit: q.deposit, rest: q.rest } : {}) },
    promoCode: retry ? undefined : (link.promo ?? undefined),
    adTracking: clientIp || userAgent ? { clientIp, userAgent } : undefined,
    visitorId: request.cookies.get(VISITOR_COOKIE)?.value,
  });
  await recordOrdered(link.code, ref).catch(() => {});

  if (!withDeposit) {
    const claimed = await orderStore.claimForMetaCapi(ref);
    if (claimed) await sendMetaPurchaseEvent(claimed);
  }
  return NextResponse.json({ ref, url: withDeposit ? waylLink!.url : confirmationUrl, mock: withDeposit ? isWaylMockMode() : false });
}

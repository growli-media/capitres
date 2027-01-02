import { NextRequest, NextResponse } from "next/server";
import { isValidPhoneNumber } from "libphonenumber-js/min";
import { catalog } from "@/lib/catalog";
import { computeTotals, shippingRateIntl } from "@/lib/commerce/config";
import { listActiveDiscounts } from "@/lib/discounts";
import { loadRates } from "@/lib/fx";
import { computeBogoDiscount, type BogoLine } from "@/lib/commerce/bogo";
import { validatePromoCode } from "@/lib/promo-codes";
import {
  createWaylPaymentLink,
  isWaylMockMode,
  type WaylLineItem,
} from "@/lib/payments/wayl";
import { getGesRates, getGesCountries, type GesRateQuote } from "@/lib/shipping/ges";
import { FALLBACK_SHIPPING_METHOD } from "@/lib/shipping/constants";
import { estimatePhysicalWeightKg } from "@/lib/shipping/weight";
import { chargeIqd, iqdPerUsd } from "@/lib/money";
import { newOrderRef, orderStore, type OrderLine } from "@/lib/orders/store";
import { isValidEmail } from "@/lib/server/records";
import { CONSENT_COOKIE, CONSENT_REJECTED } from "@/lib/analytics/consent";
import { sendMetaPurchaseEvent } from "@/lib/analytics/meta-capi";
import { VISITOR_COOKIE } from "@/lib/analytics/visitor-cookie";
import { getBundle } from "@/lib/bundles/store";
import { bundleAccess, bundleOpen, setShares, type Prices } from "@/lib/bundles/shared";

interface CheckoutLineInput {
  productSlug: string;
  variantId?: string;
  colorKey?: string;
  qty: number;
  giftCard?: {
    denomination: number;
    recipientEmail: string;
    recipientName: string;
    senderName: string;
    message: string;
  };
  /** Set when this line is one item of a set; the set price is re-derived and checked here. */
  bundleId?: string;
  bundleGroup?: string;
  bundleKey?: string;
}

interface CheckoutInput {
  locale: string;
  promoCode?: string;
  /** "wayl" (card/wallet, redirects to Wayl's hosted page — no customer
   * data collected on our side, Wayl's own page asks for it) or "cod"
   * (Cash on Delivery, Iraq-only, collected directly on our form). */
  paymentMethod?: "wayl" | "cod";
  /** The currency the customer shopped in; USD/EUR prices are charged in IQD at the dashboard exchange rate. */
  currency?: "IQD" | "USD" | "EUR";
  /** The region choice made at the top of checkout — drives the shipping
   * rate (5,000 IQD domestic; international is priced by GES Express,
   * see shippingCountry/shippingMethod below). Required for "wayl" (the
   * only signal we have, since that path collects no address on our
   * side); ignored for "cod", which is always "IQ" by construction. */
  region?: "IQ" | "INTL";
  /** Required when paymentMethod === "wayl" && region === "INTL" and the
   * cart has physical items — the destination the customer picked in the
   * GES shipping-options screen, exactly as returned by GES's own
   * /api/countries country_name (so this re-query hits the same record
   * the client's preview priced). */
  shippingCountry?: string;
  /** Which of Prime/Rapid/XLine/EcoLine the customer clicked — a service
   * *name* only, never a price. The authoritative USD amount is always
   * re-fetched from GES right here, matching this route's existing rule
   * of never trusting the client for a priced amount. */
  shippingMethod?: string;
  /** Required only when paymentMethod === "cod". Iraq-only by
   * construction — no country field, since COD never ships elsewhere. */
  customer?: {
    firstName: string;
    middleName: string;
    lastName: string;
    email?: string;
    /** Already E.164 — CheckoutFlow formats it client-side before
     * submitting. Re-validated here regardless, since the client is
     * never trusted for a payment-adjacent field. */
    phone: string;
    landmark: string;
    city: string;
    governorate: string;
    notes?: string;
  };
  lines: CheckoutLineInput[];
}

/**
 * Creates an order and, for card payments, a Wayl hosted-payment link.
 * Prices are always re-derived from the catalog on the server — the
 * client's cart snapshot is never trusted for amounts.
 */
export async function POST(request: NextRequest) {
  await loadRates();
  let input: CheckoutInput;
  try {
    input = (await request.json()) as CheckoutInput;
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }

  const locale = ["en", "ar", "ku"].includes(input.locale)
    ? input.locale
    : "en";

  if (!input.lines?.length) {
    return NextResponse.json({ error: "empty-cart" }, { status: 400 });
  }

  const paymentMethod = input.paymentMethod === "cod" ? "cod" : "wayl";
  const hasPhysical = input.lines.some((l) => !l.giftCard);

  if (paymentMethod === "cod" && !hasPhysical) {
    return NextResponse.json({ error: "cod-unavailable" }, { status: 400 });
  }

  if (paymentMethod === "wayl" && input.region !== "IQ" && input.region !== "INTL") {
    return NextResponse.json({ error: "invalid-region" }, { status: 400 });
  }
  const region: "IQ" | "INTL" = paymentMethod === "cod" ? "IQ" : input.region!;

  if (paymentMethod === "wayl" && region === "INTL" && hasPhysical) {
    if (!input.shippingCountry?.trim() || !input.shippingMethod?.trim()) {
      return NextResponse.json({ error: "missing-shipping-selection" }, { status: 400 });
    }
  }

  const c = input.customer;
  const emailTrimmed = c?.email?.trim() ?? "";
  if (paymentMethod === "cod") {
    if (
      !c?.firstName?.trim() ||
      !c?.middleName?.trim() ||
      !c?.lastName?.trim() ||
      !c?.phone?.trim() ||
      !isValidPhoneNumber(c?.phone ?? "") ||
      (emailTrimmed && !isValidEmail(emailTrimmed)) ||
      !c?.governorate?.trim() ||
      !c?.city?.trim() ||
      !c?.landmark?.trim()
    ) {
      return NextResponse.json({ error: "invalid-customer" }, { status: 400 });
    }
  }

  const orderLines: OrderLine[] = [];
  const payCurrency: "IQD" | "USD" | "EUR" = input.currency === "USD" || input.currency === "EUR" ? input.currency : "IQD";
  const waylLineItems: WaylLineItem[] = [];
  // Parallel to orderLines, physical products only (gift cards have no
  // meaningful category and are excluded from both BOGO pools) — fed to
  // computeBogoDiscount() below once every line's real catalog price is
  // known.
  const bogoLines: BogoLine[] = [];

  // Sets: every line that belongs to a set is re-priced here from the live set and catalog prices. The set must be
  // open, the customer must have had access to it, and its items must be there complete and in equal numbers.
  const setShare = new Map<number, { iqd: number; usd: number; eur: number; name: string }>();
  const groups = new Map<string, number[]>();
  input.lines.forEach((l, i) => {
    if (l.bundleId || l.bundleGroup) groups.set(`${l.bundleId}|${l.bundleGroup}`, [...(groups.get(`${l.bundleId}|${l.bundleGroup}`) ?? []), i]);
  });
  for (const idxs of groups.values()) {
    const first = input.lines[idxs[0]];
    const bundle = first.bundleId ? await getBundle(String(first.bundleId)) : null;
    const lines = idxs.map((i) => input.lines[i]);
    const slugs = lines.map((l) => l.productSlug).sort();
    const ok =
      !!bundle &&
      bundleOpen(bundle) &&
      bundleAccess(bundle, first.bundleKey) &&
      slugs.length === bundle.slugs.length &&
      slugs.join("|") === [...bundle.slugs].sort().join("|") &&
      lines.every((l) => l.qty === first.qty && !l.giftCard);
    if (!ok) return NextResponse.json({ error: "invalid-bundle" }, { status: 400 });
    const items = [];
    for (const slug of bundle.slugs) {
      const p = await catalog.getProduct(slug);
      if (!p) return NextResponse.json({ error: "invalid-bundle" }, { status: 400 });
      items.push(p);
    }
    const shares = setShares(bundle.price, items.map((p) => ({ IQD: p.price.amount, USD: p.priceByCurrency.USD, EUR: p.priceByCurrency.EUR }) as Prices));
    for (const i of idxs) {
      const at = bundle.slugs.indexOf(input.lines[i].productSlug);
      setShare.set(i, { iqd: shares.IQD[at], usd: shares.USD[at], eur: shares.EUR[at], name: bundle.name.en });
    }
  }

  for (const [lineIndex, line] of input.lines.entries()) {
    const product = await catalog.getProduct(line.productSlug);
    if (!product) {
      return NextResponse.json(
        { error: "unknown-product", slug: line.productSlug },
        { status: 400 },
      );
    }
    const qty = Math.max(1, Math.min(20, Math.floor(line.qty)));

    if (product.giftCard) {
      const denomination = line.giftCard?.denomination;
      if (
        !denomination ||
        !product.giftCard.denominations.includes(denomination) ||
        !isValidEmail(line.giftCard?.recipientEmail ?? "")
      ) {
        return NextResponse.json({ error: "invalid-gift-card" }, { status: 400 });
      }
      orderLines.push({
        productSlug: product.slug,
        title: product.title.en,
        qty,
        unitAmount: denomination,
        giftCard: {
          denomination,
          recipientEmail: line.giftCard!.recipientEmail.trim(),
          recipientName: line.giftCard!.recipientName?.trim() ?? "",
          senderName: line.giftCard!.senderName?.trim() ?? "",
          message: line.giftCard!.message?.slice(0, 500) ?? "",
        },
      });
      waylLineItems.push({
        label: `${product.title.en} (${denomination.toLocaleString("en-US")} IQD) x${qty}`,
        amount: denomination * qty,
        type: "increase",
      });
      continue;
    }

    const variant = product.variants.find((v) => v.id === line.variantId);
    if (!variant) {
      return NextResponse.json(
        { error: "unknown-variant", slug: line.productSlug },
        { status: 400 },
      );
    }
    if (variant.stock < qty) {
      return NextResponse.json(
        { error: "insufficient-stock", slug: line.productSlug, size: variant.size },
        { status: 409 },
      );
    }
    const color = line.colorKey
      ? product.colors.find((c) => c.key === line.colorKey)
      : undefined;

    // Paying in USD/EUR: the IQD sent to Wayl is the displayed price x the dashboard exchange rate.
    const share = setShare.get(lineIndex);
    const unitIqd = share
      ? chargeIqd(share.iqd, { IQD: share.iqd, USD: share.usd, EUR: share.eur }, payCurrency)
      : chargeIqd(product.price.amount, product.priceByCurrency, payCurrency);
    const setTag = share ? ` [SET: ${share.name}]` : "";
    orderLines.push({
      productSlug: product.slug,
      title: `${product.preorder ? `${product.title.en} (PRE-ORDER)` : product.title.en}${setTag}`,
      size: variant.size,
      color: color?.name.en,
      qty,
      unitAmount: unitIqd,
    });
    waylLineItems.push({
      label: `${product.title.en}${setTag}${product.preorder ? " (PRE-ORDER)" : ""}${color ? ` (${color.name.en})` : ""} ${variant.size} x${qty}`,
      amount: unitIqd * qty,
      type: "increase",
    });
    bogoLines.push({
      productSlug: product.slug,
      category: product.category,
      qty,
      unitAmount: unitIqd,
    });
  }

  const subtotal = orderLines.reduce((s, l) => s + l.unitAmount * l.qty, 0);
  const promo = input.promoCode ? await validatePromoCode(input.promoCode, region) : undefined;
  // The customer's cart showed a discount from this code — if it's no
  // longer valid (expired, used up, region-mismatched, or removed since
  // they applied it), fail the checkout rather than silently charging full
  // price for what looked like a discounted order.
  if (input.promoCode && !promo) {
    return NextResponse.json({ error: "invalid-promo" }, { status: 400 });
  }
  const bogoDiscount =
    promo?.type === "bogo" && promo.bogo ? computeBogoDiscount(bogoLines, promo.bogo) : 0;
  const physicalItems = orderLines.some((l) => !l.giftCard);

  // Authoritative shipping quote — the client's earlier pick (from the
  // GES shipping-options screen) is only ever a preview. Re-derive both
  // the weight and the price server-side from the just-validated order
  // lines, and fail outright on any disagreement rather than silently
  // falling back to a guess, exactly like an invalid promo code above.
  let shippingAmountIntlIqd: number | undefined;
  let confirmedShippingMethod: string | undefined;
  let shippingCountryCode: string | undefined;

  if (paymentMethod === "wayl" && region === "INTL" && physicalItems) {
    const physicalQty = orderLines.filter((l) => !l.giftCard).reduce((s, l) => s + l.qty, 0);
    const weightKg = estimatePhysicalWeightKg(physicalQty);
    let quote: GesRateQuote;
    try {
      quote = await getGesRates(input.shippingCountry!, weightKg);
    } catch (err) {
      console.error("[checkout] GES rate re-check failed:", err);
      return NextResponse.json({ error: "shipping-quote-failed" }, { status: 502 });
    }
    if (!quote.available) {
      // GES genuinely has no service for this destination right now —
      // the only thing the client could have offered here is the flat
      // fallback rate (CheckoutFlow.tsx only shows that option when its
      // own quote also came back unavailable). Anything else means the
      // client is out of sync with what's actually being charged.
      if (input.shippingMethod !== FALLBACK_SHIPPING_METHOD) {
        return NextResponse.json({ error: "shipping-unavailable" }, { status: 409 });
      }
      const countries = await getGesCountries().catch(() => []);
      shippingCountryCode = countries.find((c) => c.countryName === input.shippingCountry)?.countryCode;
      shippingAmountIntlIqd = shippingRateIntl();
      confirmedShippingMethod = FALLBACK_SHIPPING_METHOD;
    } else {
      // GES does have service now — always price from its real tiers
      // even if the client's stale preview only offered the fallback
      // (e.g. GES came back up between the quote and this submit), so a
      // destination with real coverage is never charged the flatter,
      // possibly-worse legacy rate instead.
      const tier = quote.tiers.find((t) => t.name === input.shippingMethod);
      if (!tier) {
        return NextResponse.json({ error: "shipping-method-unavailable" }, { status: 409 });
      }
      shippingAmountIntlIqd = Math.round(tier.priceUsd * iqdPerUsd());
      confirmedShippingMethod = tier.name;
      shippingCountryCode = quote.countryCode;
    }
  }

  const totals = computeTotals(subtotal, promo, {
    physicalItems,
    region,
    extraDiscount: bogoDiscount,
    shippingAmountIntl: shippingAmountIntlIqd,
    autoDiscounts: await listActiveDiscounts().catch(() => []),
    physicalQty: orderLines.filter((l) => !l.giftCard).reduce((n, l) => n + l.qty, 0),
  });

  if (totals.discount > 0) {
    waylLineItems.push({
      label: `Discount ${promo!.code}`,
      amount: totals.discount,
      type: "decrease",
    });
  }
  if (totals.shipping > 0) {
    waylLineItems.push({
      label: "Shipping",
      amount: totals.shipping,
      type: "increase",
    });
  }

  const ref = newOrderRef();
  const origin = request.nextUrl.origin;
  const confirmationUrl = `${origin}/${locale}/checkout/confirmation?ref=${ref}`;
  const mockCheckoutUrl = `${origin}/${locale}/pay-mock?ref=${ref}`;
  // Wayl requires HTTPS webhook URLs — localhost dev runs without one.
  const webhookUrl = origin.startsWith("https://")
    ? `${origin}/api/webhooks/wayl`
    : undefined;

  let link: Awaited<ReturnType<typeof createWaylPaymentLink>> | undefined;
  if (paymentMethod === "wayl") {
    try {
      link = await createWaylPaymentLink(
        {
          referenceId: ref,
          total: totals.total,
          lineItems: waylLineItems,
          redirectionUrl: confirmationUrl,
          webhookUrl,
          customParameter: JSON.stringify({ locale }),
        },
        mockCheckoutUrl,
      );
    } catch (err) {
      console.error("[checkout] Wayl link creation failed:", err);
      return NextResponse.json({ error: "payment-init" }, { status: 502 });
    }
  }

  // Captured here because this is the one request in the whole payment
  // flow that's actually the customer's browser — the Wayl webhook that
  // later confirms payment is server-to-server and sees none of this.
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    undefined;
  const userAgent = request.headers.get("user-agent") ?? undefined;
  const fbp = request.cookies.get("_fbp")?.value;
  const fbc = request.cookies.get("_fbc")?.value;
  const visitorId = request.cookies.get(VISITOR_COOKIE)?.value;

  await orderStore.create({
    ref,
    createdAt: new Date().toISOString(),
    locale,
    status: paymentMethod === "cod" ? "CashOnDelivery" : "Created",
    waylLinkId: link?.id,
    paymentMethod: paymentMethod === "cod" ? "CashOnDelivery" : null,
    mock: link?.mock ?? false,
    // "wayl" orders start with nothing — we no longer ask for anything
    // before redirecting, so Wayl's own hosted page doesn't ask twice.
    // The webhook backfills this once the customer tells Wayl who they
    // are (see src/app/api/webhooks/wayl/route.ts).
    customer:
      paymentMethod === "cod"
        ? {
            firstName: c!.firstName.trim(),
            middleName: c!.middleName.trim(),
            lastName: c!.lastName.trim(),
            email: emailTrimmed || undefined,
            phone: c!.phone.trim(),
            country: "IQ",
            landmark: c!.landmark.trim(),
            city: c!.city.trim(),
            governorate: c!.governorate.trim(),
            notes: c!.notes?.slice(0, 500),
          }
        // A real ISO code once GES has confirmed a serviceable
        // destination, instead of the bare "IQ"/"INTL" placeholder — may
        // still be overwritten later by the Wayl webhook's own
        // mergeCustomer patch once the customer tells Wayl their actual
        // delivery address, which is expected, not a bug.
        : { country: shippingCountryCode ?? region },
    lines: orderLines,
    totals: {
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      total: totals.total,
    },
    shippingMethod: confirmedShippingMethod,
    promoCode: promo?.code,
    adTracking:
      request.cookies.get(CONSENT_COOKIE)?.value === CONSENT_REJECTED
        ? { optedOut: true }
        : clientIp || userAgent || fbp || fbc
        ? { clientIp, userAgent, fbp, fbc }
        : undefined,
    visitorId,
  });

  if (paymentMethod === "cod") {
    // COD orders never touch Wayl, so the webhook that normally fires
    // this never runs — send it here instead, right after the order is
    // durably created.
    const claimed = await orderStore.claimForMetaCapi(ref);
    if (claimed) await sendMetaPurchaseEvent(claimed);
  }

  return NextResponse.json({
    ref,
    url: paymentMethod === "cod" ? confirmationUrl : link!.url,
    mock: paymentMethod === "cod" ? false : isWaylMockMode(),
  });
}

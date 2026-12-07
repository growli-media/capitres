import { NextRequest, NextResponse } from "next/server";
import { appendRecord } from "@/lib/server/records";
import { toE164 } from "@/lib/phone";

/** Back-in-stock requests from product pages: a WhatsApp number, optionally
 * for one specific size. Messaged once by src/lib/restock.ts. */
export async function POST(request: NextRequest) {
  const { phone, productSlug, locale, size } = (await request
    .json()
    .catch(() => ({}))) as Record<string, string | undefined>;

  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15 || !productSlug) {
    return NextResponse.json({ error: "invalid-input" }, { status: 400 });
  }
  await appendRecord("restock-notify", {
    phone: toE164(phone!),
    productSlug,
    locale,
    size: size && size.length <= 12 ? size : undefined,
  });
  return NextResponse.json({ ok: true });
}

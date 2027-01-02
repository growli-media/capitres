import { NextRequest, NextResponse } from "next/server";
import { appendRecord } from "@/lib/server/records";
import { parseContact } from "@/lib/contact";

/** Back-in-stock requests from product pages: a WhatsApp number or an email,
 * optionally for one specific size. Messaged once by src/lib/restock.ts. */
export async function POST(request: NextRequest) {
  const { phone, email, productSlug, locale, size } = (await request
    .json()
    .catch(() => ({}))) as Record<string, string | undefined>;

  const contact = parseContact(String(phone ?? email ?? ""));
  if (!contact || !productSlug) {
    return NextResponse.json({ error: "invalid-input" }, { status: 400 });
  }
  await appendRecord("restock-notify", {
    ...contact,
    productSlug,
    locale,
    size: size && size.length <= 12 ? size : undefined,
  });
  return NextResponse.json({ ok: true });
}

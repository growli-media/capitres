import { NextRequest, NextResponse } from "next/server";
import { isValidEmail } from "@/lib/server/records";
import { getPopupSettings, signupForPopup } from "@/lib/popup/settings";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { email?: string; phone?: string; locale?: string; slug?: string };
  const email = (body.email ?? "").trim();
  if (!email || email.length > 254 || !isValidEmail(email)) {
    return NextResponse.json({ error: "invalid-email" }, { status: 400 });
  }
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  const settings = await getPopupSettings();
  if (!settings.enabled) return NextResponse.json({ error: "off" }, { status: 403 });
  try {
    const { code } = await signupForPopup({
      email,
      phone: (body.phone ?? "").trim().slice(0, 30),
      locale: ["en", "ar", "ku"].includes(body.locale ?? "") ? (body.locale as string) : "en",
      productSlug: body.slug ? String(body.slug).slice(0, 120) : null,
      settings,
    });
    return NextResponse.json({ ok: true, code });
  } catch {
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

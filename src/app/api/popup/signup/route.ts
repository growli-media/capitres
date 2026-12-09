import { NextRequest, NextResponse } from "next/server";
import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { isValidEmail } from "@/lib/server/records";
import { getPopupSettings, signupForPopup } from "@/lib/popup/settings";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { email?: string; phone?: string; locale?: string; slug?: string };
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  const settings = await getPopupSettings();
  if (!settings.enabled) return NextResponse.json({ error: "off" }, { status: 403 });

  // Only the fields the dashboard turned on are read; required ones must be there; with two optional fields one is enough.
  const email = settings.emailMode === "off" ? "" : (body.email ?? "").trim();
  const phoneRaw = settings.phoneMode === "off" ? "" : (body.phone ?? "").trim().slice(0, 30);
  if (email ? email.length > 254 || !isValidEmail(email) : settings.emailMode === "required") {
    return NextResponse.json({ error: "invalid-email" }, { status: 400 });
  }
  const parsed = phoneRaw ? parsePhoneNumberFromString(phoneRaw, "IQ") : undefined;
  if (phoneRaw ? !parsed?.isValid() : settings.phoneMode === "required") {
    return NextResponse.json({ error: "invalid-phone" }, { status: 400 });
  }
  if (!email && !phoneRaw) return NextResponse.json({ error: "missing" }, { status: 400 });
  try {
    const { code } = await signupForPopup({
      email,
      phone: parsed?.number ?? "",
      locale: ["en", "ar", "ku"].includes(body.locale ?? "") ? (body.locale as string) : "en",
      productSlug: body.slug ? String(body.slug).slice(0, 120) : null,
      settings,
    });
    return NextResponse.json({ ok: true, code });
  } catch {
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

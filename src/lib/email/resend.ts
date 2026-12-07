import "server-only";
import { Resend } from "resend";

/**
 * Transactional email — the admin password-reset code, and a notification
 * whenever a customer submits the storefront contact form.
 *
 * MOCK MODE: when RESEND_API_KEY is unset, the code is logged to the
 * server console instead of actually emailed, so the reset flow is
 * still fully testable in local dev without a Resend account. Setting
 * the env var is the only change needed to send real email — no code
 * edits (same pattern as src/lib/payments/wayl.ts's mock mode).
 */

const FROM = process.env.RESEND_FROM_EMAIL || "CAPITRES Admin <onboarding@resend.dev>";
/** Where storefront contact-form submissions land. The message itself is
 * also always saved to the admin's Messages list (src/lib/server/records.ts)
 * regardless of whether this send succeeds, so nothing is lost to a
 * misfiled or bounced email. */
const CONTACT_INBOX = "capitresoficial@gmail.com";

export function isEmailMockMode(): boolean {
  return !process.env.RESEND_API_KEY;
}

function client(): Resend {
  return new Resend(process.env.RESEND_API_KEY);
}

export async function sendPasswordResetEmail(email: string, code: string): Promise<void> {
  if (isEmailMockMode()) {
    console.log(`[email:mock] password reset code for ${email}: ${code}`);
    return;
  }
  const { error } = await client().emails.send({
    from: FROM,
    to: email,
    subject: `Your CAPITRES admin reset code: ${code}`,
    text:
      `Your password reset code is ${code}.\n\n` +
      `It expires in 10 minutes and can only be used once. ` +
      `If you didn't request this, you can ignore this email.`,
  });
  if (error) {
    throw new Error(`Failed to send password reset email: ${error.message}`);
  }
}

export async function sendContactNotification(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  if (isEmailMockMode()) {
    console.log(`[email:mock] contact form message from ${input.name} <${input.email}>: ${input.message}`);
    return;
  }
  const { error } = await client().emails.send({
    from: FROM,
    to: CONTACT_INBOX,
    replyTo: input.email,
    subject: `Contact form: ${input.subject} — ${input.name}`,
    text: `From: ${input.name} <${input.email}>\nSubject: ${input.subject}\n\n${input.message}`,
  });
  if (error) {
    // A failed notification email shouldn't fail the customer's submission —
    // it's already saved to the admin Messages list either way.
    console.error("Failed to send contact notification email:", error.message);
  }
}

const RESTOCK_COPY = {
  en: { subject: (t: string) => `${t} is back in stock`, line: (t: string, size?: string) => `Good news — ${t}${size ? ` (size ${size})` : ""} is back in stock.`, cta: "Shop now", foot: "You asked us to let you know. This is a one-time email." },
  ar: { subject: (t: string) => `${t} عاد إلى المخزون`, line: (t: string, size?: string) => `أخبار سارة — ${t}${size ? ` (المقاس ${size})` : ""} عاد إلى المخزون.`, cta: "تسوّق الآن", foot: "لقد طلبت أن نعلمك. هذه رسالة لمرة واحدة." },
  ku: { subject: (t: string) => `${t} گەڕایەوە بۆ کۆگا`, line: (t: string, size?: string) => `هەواڵی خۆش — ${t}${size ? ` (قەبارەی ${size})` : ""} گەڕایەوە بۆ کۆگا.`, cta: "ئێستا بیکڕە", foot: "تۆ داوات کرد ئاگادارت بکەینەوە. ئەمە تەنها یەک ئیمەیڵە." },
} as const;

/** One-time "it's back" email for a back-in-stock request. Returns true
 * when sent (or logged in mock mode), false on a send failure — a failure
 * must never break the admin's product save. */
export async function sendRestockEmail(input: {
  to: string;
  locale: string;
  title: string;
  size?: string;
  url: string;
}): Promise<boolean> {
  const c = RESTOCK_COPY[(input.locale as "en" | "ar" | "ku") in RESTOCK_COPY ? (input.locale as "en" | "ar" | "ku") : "en"];
  const rtl = input.locale === "ar" || input.locale === "ku";
  if (isEmailMockMode()) {
    console.log(`[email:mock] back in stock → ${input.to}: ${input.title} ${input.size ?? ""} ${input.url}`);
    return true;
  }
  const font = rtl ? "'Noto Kufi Arabic',Tahoma,sans-serif" : "'SFT Schrifted Sans',Arial,sans-serif";
  const esc = (x: string) => x.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const html = `<div dir="${rtl ? "rtl" : "ltr"}" style="font-family:${font};max-width:480px;margin:0 auto;padding:24px;color:#0a0a0a">
<p style="font-size:13px;letter-spacing:.2em;font-weight:700">CAPITRES</p>
<p style="font-size:16px;line-height:1.6">${esc(c.line(input.title, input.size))}</p>
<p><a href="${esc(input.url)}" style="display:inline-block;background:#0a0a0a;color:#fff;padding:12px 22px;text-decoration:none;font-size:13px;font-weight:700">${esc(c.cta)}</a></p>
<p style="font-size:12px;color:#777">${esc(c.foot)}</p></div>`;
  const { error } = await client().emails.send({
    from: process.env.RESEND_FROM_EMAIL || "CAPITRES <onboarding@resend.dev>",
    to: input.to,
    subject: c.subject(input.title),
    html,
    text: `${c.line(input.title, input.size)}\n${input.url}\n\n${c.foot}`,
  });
  if (error) {
    console.error("Failed to send back-in-stock email:", error.message);
    return false;
  }
  return true;
}

import "server-only";
import { sql, jsonb } from "@/lib/db/client";
import { cleanPopupSettings, DEFAULT_POPUP, type PopupSettings } from "./types";

/** Latest saved settings. Any problem (no database, no row) falls back to the safe default: popup off. */
export async function getPopupSettings(): Promise<PopupSettings> {
  if (!process.env.DATABASE_URL) return DEFAULT_POPUP;
  try {
    const rows = await sql<{ payload: Record<string, unknown> }[]>`
      select payload from records where kind = 'popup-settings' order by id desc limit 1
    `;
    return rows[0] ? cleanPopupSettings(rows[0].payload) : DEFAULT_POPUP;
  } catch {
    return DEFAULT_POPUP;
  }
}

/** Saves a new settings row (history is kept, the newest row wins). Adds one row to the existing records table. */
export async function savePopupSettings(next: PopupSettings): Promise<void> {
  await sql`insert into records (kind, payload) values ('popup-settings', ${jsonb(next as unknown as Record<string, unknown>)})`;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randomCode(percent: number): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return `CLUB${percent}-${s}`;
}

/**
 * Signs an email up and returns its one-time code. The same email always gets the same code back
 * (no stacking by re-entering it). The code is a normal promo code: percent off, one use, expires.
 */
export async function signupForPopup(input: {
  email: string; phone: string; locale: string; productSlug: string | null; settings: PopupSettings;
}): Promise<{ code: string; existing: boolean }> {
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  // The same email (or the same WhatsApp number) always gets the same code back: no stacking by re-entering.
  const prior = await sql<{ code: string }[]>`
    select payload->>'code' as code from records
    where kind = 'newsletter' and payload->>'code' is not null
      and ((${email} <> '' and payload->>'email' = ${email}) or (${phone} <> '' and payload->>'phone' = ${phone}))
    order by id asc limit 1
  `;
  if (prior[0]?.code) return { code: prior[0].code, existing: true };

  const endsAt = new Date(Date.now() + input.settings.validDays * 86_400_000).toISOString();
  let code = "";
  for (let i = 0; i < 6 && !code; i++) {
    const c = randomCode(input.settings.percent);
    const ins = await sql<{ code: string }[]>`
      insert into promo_codes (code, type, value, max_uses, ends_at)
      values (${c}, 'percent', ${input.settings.percent}, 1, ${endsAt})
      on conflict (code) do nothing
      returning code
    `;
    if (ins[0]) code = c;
  }
  if (!code) throw new Error("code-generation-failed");

  await sql`insert into records (kind, payload) values ('newsletter', ${jsonb({
    email: email || undefined, phone: phone || undefined, locale: input.locale, source: "popup",
    productSlug: input.productSlug, percent: input.settings.percent, code,
  })})`;
  return { code, existing: false };
}

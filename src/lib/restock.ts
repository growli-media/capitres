import "server-only";
import { sql } from "@/lib/db/client";
import { appendRecord } from "@/lib/server/records";
import { isManychatMock, sendRestockWhatsApp } from "@/lib/manychat";
import { isEmailMockMode, sendRestockEmail } from "@/lib/email/resend";

const MAX_PER_RUN = 200;

/** After a product's stock is saved: WhatsApp or email everyone who asked to be told
 * when it (or one of its sizes) returned. Each request is messaged once —
 * a "restock-sent" record is written per contact so re-saving never repeats.
 * While a
 * channel is not set up on the live site its requests stay waiting instead of
 * being marked as sent. Never throws: the admin's save must not fail because of messaging. */
export async function sendRestockAlerts(slug: string): Promise<number> {
  try {
    const prod = await sql<{ id: string; title_en: string; title_ar: string; title_ku: string }[]>`
      select id, title_en, title_ar, title_ku from products where slug = ${slug} and archived = false
    `;
    if (!prod[0]) return 0;
    const inStock = new Set(
      (await sql<{ size: string }[]>`select size from product_variants where product_id = ${prod[0].id} and stock > 0`).map((r) => r.size),
    );
    if (inStock.size === 0) return 0;

    const asked = await sql<{ payload: { phone?: string; email?: string; size?: string; locale?: string } }[]>`
      select payload from records where kind = 'restock-notify' and payload->>'productSlug' = ${slug} order by created_at asc limit 2000
    `;
    const sent = await sql<{ payload: { phone?: string; email?: string; size?: string | null } }[]>`
      select payload from records where kind = 'restock-sent' and payload->>'productSlug' = ${slug} limit 5000
    `;
    const key = (e?: string, s?: string | null) => `${e ?? ""}|${s ?? ""}`;
    const done = new Set(sent.map((r) => key(r.payload.phone ?? r.payload.email, r.payload.size)));

    const live = process.env.NODE_ENV === "production";
    const canWhatsApp = !(live && isManychatMock());
    const canEmail = !(live && isEmailMockMode());

    let count = 0;
    for (const { payload } of asked) {
      if (count >= MAX_PER_RUN) break;
      const phone = payload.phone?.trim();
      const email = phone ? undefined : payload.email?.trim();
      if (!(phone ? canWhatsApp : email && canEmail)) continue;
      const size = payload.size || null;
      const k = key(phone ?? email, size);
      if (done.has(k)) continue;
      if (size ? !inStock.has(size) : false) continue; // that size still sold out
      const loc = ["en", "ar", "ku"].includes(payload.locale ?? "") ? payload.locale! : "en";
      const title = loc === "ar" ? prod[0].title_ar : loc === "ku" ? prod[0].title_ku : prod[0].title_en;
      const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
      const msg = { title, size: size ?? undefined, url: `${base}/${loc}/products/${slug}` };
      const ok = phone ? await sendRestockWhatsApp({ phone, ...msg }) : await sendRestockEmail({ email: email!, locale: loc, ...msg });
      if (ok) {
        done.add(k);
        await appendRecord("restock-sent", { ...(phone ? { phone } : { email }), productSlug: slug, size });
        count++;
      }
    }
    return count;
  } catch (e) {
    console.error("restock alerts failed:", e);
    return 0;
  }
}

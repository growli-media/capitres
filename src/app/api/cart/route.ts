import { NextRequest, NextResponse } from "next/server";
import { sql, jsonb } from "@/lib/db/client";
import { VISITOR_COOKIE } from "@/lib/analytics/visitor-cookie";
import { sanitizeCartLines } from "@/lib/cart/sanitize";

/**
 * Server-side backup of the shopping cart, keyed by the anonymous
 * capitres_vid cookie (see src/proxy.ts). The browser's localStorage is
 * still the source of truth; this exists so a cart survives Android
 * killing/resetting a backgrounded page (e.g. an incoming phone call).
 * Driven by <CartPersistence> — see that component for the sync rules.
 *
 * Everything degrades to a silent no-op without DATABASE_URL (the demo
 * catalog mode) or without the cookie, so the storefront never errors
 * over a backup that's purely a safety net.
 */

const RETENTION_DAYS = 30;
const MAX_BODY_CHARS = 100_000;
const VISITOR_ID = /^[0-9a-f-]{8,64}$/i;

function visitorId(request: NextRequest): string | null {
  const id = request.cookies.get(VISITOR_COOKIE)?.value;
  return id && VISITOR_ID.test(id) ? id : null;
}

const noContent = () => new NextResponse(null, { status: 204 });

export async function GET(request: NextRequest) {
  const id = visitorId(request);
  if (!id || !process.env.DATABASE_URL) return noContent();
  try {
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 86_400_000);
    const rows = await sql<{ lines: unknown; promo_code: string | null }[]>`
      select lines, promo_code from carts
      where visitor_id = ${id} and updated_at > ${cutoff}
    `;
    const lines = sanitizeCartLines(rows[0]?.lines);
    if (!lines || lines.length === 0) return noContent();
    return NextResponse.json(
      { lines, promoCode: rows[0].promo_code ?? undefined },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return noContent();
  }
}

/** POST (not PUT) so navigator.sendBeacon — the only call that reliably
 * completes while a page is being torn down — can use it. An empty
 * `lines` array deletes the backup (cart emptied or order placed). */
export async function POST(request: NextRequest) {
  const id = visitorId(request);
  if (!id || !process.env.DATABASE_URL) return noContent();

  const text = await request.text().catch(() => "");
  if (!text || text.length > MAX_BODY_CHARS) {
    return NextResponse.json({ error: "invalid-input" }, { status: 400 });
  }
  let body: { lines?: unknown; promoCode?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "invalid-input" }, { status: 400 });
  }
  const lines = sanitizeCartLines(body.lines);
  if (!lines) return NextResponse.json({ error: "invalid-input" }, { status: 400 });

  try {
    if (lines.length === 0) {
      await sql`delete from carts where visitor_id = ${id}`;
    } else {
      const promo =
        typeof body.promoCode === "string" && body.promoCode.length <= 64
          ? body.promoCode
          : null;
      await sql`
        insert into carts (visitor_id, lines, promo_code, updated_at)
        values (${id}, ${jsonb(lines)}, ${promo}, now())
        on conflict (visitor_id) do update
          set lines = excluded.lines,
              promo_code = excluded.promo_code,
              updated_at = now()
      `;
    }
  } catch {
    // Best-effort backup — never surface a failure to the shopper.
  }
  return noContent();
}

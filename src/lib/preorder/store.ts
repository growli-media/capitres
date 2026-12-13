import "server-only";
import { randomBytes } from "node:crypto";
import { sql, jsonb } from "@/lib/db/client";
import { orderStore } from "@/lib/orders/store";
import { PAID_STATUSES } from "@/lib/admin/queries";
import { isOfferDesign, type OfferDesign, type OfferLang } from "@/components/preorder/types";

/** A private pre-order link. Saved as one row in the existing records table (kind "preorder-link"); opening and
 * closing a link are separate small rows (kind "preorder-event"). The discount is a normal one-use promo code
 * created with the link, so checkout, limits and expiry all use the code system that already exists. */
export interface PreorderLink {
  code: string;
  promo: string | null;
  name: string;
  phone: string;
  productSlug: string;
  design: OfferDesign;
  lang: OfferLang;
  discount: number;
  days: number;
  maxQty: number;
  /** Share of the total paid now through Wayl (0 = pay on delivery). Looks without an order form ignore it. */
  deposit: number;
  createdAt: string;
  expiresAt: string;
}

export type LinkStatus = "Sent" | "Opened" | "Ordered" | "Expired" | "Closed";
export interface PreorderRow extends PreorderLink { status: LinkStatus; openedAt: string | null; daysLeft: number }

/** True while the link has not reached its end time. */
export const isLinkOpen = (l: Pick<PreorderLink, "expiresAt">) => new Date(l.expiresAt).getTime() > Date.now();

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const PROMO_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const rand = (alphabet: string, n: number) => Array.from(randomBytes(n), (b) => alphabet[b % alphabet.length]).join("");

export interface NewLinkInput {
  name: string; phone: string; productSlug: string; design: OfferDesign; lang: OfferLang;
  discount: number; days: number; maxQty: number; deposit: number;
}

export async function createPreorderLink(input: NewLinkInput): Promise<PreorderLink> {
  const now = Date.now();
  const expiresAt = new Date(now + input.days * 86_400_000);
  let promo: string | null = null;
  if (input.discount > 0) {
    for (let i = 0; i < 6 && !promo; i++) {
      const c = `PO-${rand(PROMO_ALPHABET, 8)}`;
      const ins = await sql<{ code: string }[]>`
        insert into promo_codes (code, type, value, max_uses, ends_at)
        values (${c}, 'fixed', ${input.discount}, 1, ${expiresAt.toISOString()})
        on conflict (code) do nothing returning code`;
      if (ins[0]) promo = c;
    }
    if (!promo) throw new Error("code-generation-failed");
  }
  const link: PreorderLink = {
    code: rand(ALPHABET, 12), promo, name: input.name, phone: input.phone, productSlug: input.productSlug,
    design: input.design, lang: input.lang, discount: input.discount, days: input.days, maxQty: input.maxQty, deposit: input.deposit,
    createdAt: new Date(now).toISOString(), expiresAt: expiresAt.toISOString(),
  };
  await sql`insert into records (kind, payload) values ('preorder-link', ${jsonb(link as unknown as Record<string, unknown>)})`;
  return link;
}

/** The deposit % the admin used last (100 = pay everything now until they choose otherwise). Kept as one small row, so a value that is
 * set once stays for every new link, here and on the ManyChat page, until it is changed. */
export async function getDepositDefault(): Promise<number> {
  const r = await sql<{ payload: { deposit?: number } }[]>`select payload from records where kind = 'preorder-defaults' order by id desc limit 1`.catch(() => []);
  const v = r[0]?.payload?.deposit;
  return typeof v === "number" && v >= 0 && v <= 100 ? v : 100;
}

export async function setDepositDefault(deposit: number): Promise<void> {
  const row = jsonb({ deposit });
  const upd = await sql`update records set payload = ${row}::jsonb where kind = 'preorder-defaults' returning id`;
  if (upd.length === 0) await sql`insert into records (kind, payload) values ('preorder-defaults', ${row}::jsonb)`;
}

const isLink = (p: unknown): p is PreorderLink =>
  !!p && typeof p === "object" && typeof (p as PreorderLink).code === "string" && isOfferDesign((p as PreorderLink).design);

/** One link by its code, with its current state. Null when there is no such link. */
export async function getPreorderLink(code: string): Promise<{ link: PreorderLink; closed: boolean; opened: boolean; /** When the customer first opened the link (ms), or null. */ openedAt: number | null; ordered: boolean; orderRefs: string[] } | null> {
  if (!/^[A-Za-z0-9]{12}$/.test(code)) return null;
  const rows = await sql<{ payload: unknown }[]>`
    select payload from records where kind = 'preorder-link' and payload->>'code' = ${code} limit 1`;
  const raw = rows[0]?.payload;
  if (!isLink(raw)) return null;
  const link: PreorderLink = { ...raw, deposit: typeof raw.deposit === "number" ? raw.deposit : 0 };
  const ev = await sql<{ t: string; ref: string | null; at: Date }[]>`
    select payload->>'type' as t, payload->>'orderRef' as ref, created_at as at from records where kind = 'preorder-event' and payload->>'code' = ${code}`;
  return {
    link,
    closed: ev.some((e) => e.t === "revoked"),
    opened: ev.some((e) => e.t === "opened"),
    openedAt: ev.filter((e) => e.t === "opened").reduce<number | null>((m, e) => { const x = new Date(e.at).getTime(); return m === null || x < m ? x : m; }, null),
    ordered: ev.some((e) => e.t === "ordered"),
    orderRefs: ev.filter((e) => e.t === "ordered" && e.ref).map((e) => e.ref as string),
  };
}

/** Marks a link as used. A link takes one order only. */
export async function recordOrdered(code: string, orderRef: string): Promise<void> {
  await sql`insert into records (kind, payload) values ('preorder-event', ${jsonb({ code, type: "ordered", orderRef })})`;
}

/** Seconds left of a link's countdown: it starts the first time the link is opened (`openedAt`, null = now) and never runs
 * past the link's own expiry. */
export function secondsLeft(openedAt: number | null, expiresAt: string, sessionSeconds: number): number {
  const now = Date.now();
  const used = Math.floor((now - (openedAt ?? now)) / 1000);
  return Math.max(0, Math.min(sessionSeconds - used, Math.floor((new Date(expiresAt).getTime() - now) / 1000)));
}

export async function recordOpened(code: string): Promise<void> {
  await sql`insert into records (kind, payload) values ('preorder-event', ${jsonb({ code, type: "opened" })})`;
}

/** Closes a link and switches off its discount code. Only ever touches the code that was created with that link. */
export async function revokePreorderLink(code: string): Promise<boolean> {
  const got = await getPreorderLink(code);
  if (!got) return false;
  if (!got.closed) await sql`insert into records (kind, payload) values ('preorder-event', ${jsonb({ code, type: "revoked" })})`;
  if (got.link.promo?.startsWith("PO-")) {
    await sql`update promo_codes set ends_at = now() where code = ${got.link.promo} and (ends_at is null or ends_at > now())`;
  }
  return true;
}

export interface PreorderOverview {
  rows: PreorderRow[];
  sent: number; opened: number; ordered: number; revenue: number;
}

export async function listPreorderLinks(): Promise<PreorderOverview> {
  const [links, events, used] = await Promise.all([
    sql<{ payload: unknown }[]>`select payload from records where kind = 'preorder-link' order by id desc limit 1000`,
    sql<{ code: string; t: string; at: Date }[]>`select payload->>'code' as code, payload->>'type' as t, created_at as at from records where kind = 'preorder-event'`,
    orderStore.countsByPromoCode(),
  ]);
  const now = Date.now();
  const rows: PreorderRow[] = [];
  for (const r of links) {
    if (!isLink(r.payload)) continue;
    const l = r.payload;
    const mine = events.filter((e) => e.code === l.code);
    const opened = mine.find((e) => e.t === "opened");
    const closed = mine.some((e) => e.t === "revoked");
    const ordered = mine.some((e) => e.t === "ordered") || (!!l.promo && (used[l.promo] ?? 0) > 0);
    const status: LinkStatus = ordered ? "Ordered" : closed ? "Closed" : new Date(l.expiresAt).getTime() < now ? "Expired" : opened ? "Opened" : "Sent";
    rows.push({ ...l, deposit: typeof l.deposit === "number" ? l.deposit : 0, status, openedAt: opened ? new Date(opened.at).toISOString() : null, daysLeft: Math.max(0, Math.ceil((new Date(l.expiresAt).getTime() - now) / 86_400_000)) });
  }
  const promos = rows.map((r) => r.promo).filter((p): p is string => !!p);
  const rev = promos.length
    ? await sql<{ revenue: string }[]>`
        select coalesce(sum((totals->>'total')::int), 0)::text as revenue from orders
        where promo_code = any(${promos}) and status = any(${PAID_STATUSES}) and deleted_at is null`
    : [{ revenue: "0" }];
  return {
    rows,
    sent: rows.length,
    opened: rows.filter((r) => r.openedAt).length,
    ordered: rows.filter((r) => r.status === "Ordered").length,
    revenue: Number(rev[0]?.revenue ?? 0),
  };
}

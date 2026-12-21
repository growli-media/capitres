import "server-only";
import { unstable_cache } from "next/cache";
import { sql, jsonb } from "@/lib/db/client";

/** Meta Pixel settings. One row per save in the records table (kind "meta-pixel"); the newest wins.
 * Nothing saved yet → the Pixel from the environment, else the Capitres Pixel below. */
export const DEFAULT_PIXEL_ID = "2727315034297752";

export interface PixelSettings { enabled: boolean; pixelId: string; /** Meta "Test events" code. Only set while testing; server events then show up in Test events. */ testCode?: string }
export const cleanTestCode = (v: unknown) => (typeof v === "string" && /^[A-Za-z0-9]{3,40}$/.test(v.trim()) ? v.trim() : "");

export const cleanPixelId = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const validPixelId = (v: string) => /^\d{10,20}$/.test(v);

function fallback(): PixelSettings {
  const env = cleanPixelId(process.env.NEXT_PUBLIC_META_PIXEL_ID);
  return { enabled: true, pixelId: validPixelId(env) ? env : DEFAULT_PIXEL_ID };
}

async function read(): Promise<PixelSettings> {
  if (!process.env.DATABASE_URL) return fallback();
  try {
    const r = await sql<{ payload: Record<string, unknown> }[]>`
      select payload from records where kind = 'meta-pixel' order by id desc limit 1`;
    if (!r[0]) return fallback();
    const id = cleanPixelId(r[0].payload.pixelId);
    return { enabled: r[0].payload.enabled !== false, pixelId: validPixelId(id) ? id : fallback().pixelId, testCode: cleanTestCode(r[0].payload.testCode) };
  } catch {
    return fallback();
  }
}

/** Live read for the dashboard. */
export const getPixelFresh = read;

/** Cached for the storefront layout, refreshed every 30 seconds. */
export const getPixel = unstable_cache(read, ["meta-pixel"], { revalidate: 30 });

/** The Pixel ID (and test code) to use right now, or null when it is switched off. */
export async function activePixel(): Promise<{ pixelId: string; testCode: string } | null> {
  const p = await getPixel().catch(() => fallback());
  return p.enabled ? { pixelId: p.pixelId, testCode: p.testCode ?? "" } : null;
}

/** The Pixel ID to use right now, or null when it is switched off. */
export async function activePixelId(): Promise<string | null> {
  const p = await getPixel().catch(() => fallback());
  return p.enabled ? p.pixelId : null;
}

export async function savePixel(p: PixelSettings): Promise<void> {
  await sql`insert into records (kind, payload) values ('meta-pixel', ${jsonb(p as unknown as Record<string, unknown>)})`;
}

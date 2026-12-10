import "server-only";
import { unstable_cache } from "next/cache";
import { sql, jsonb } from "@/lib/db/client";
import { cleanAnnouncement, DEFAULT_ANNOUNCEMENT, type Announcement } from "./shared";

async function read(): Promise<Announcement> {
  if (!process.env.DATABASE_URL) return DEFAULT_ANNOUNCEMENT;
  try {
    const r = await sql<{ payload: Record<string, unknown> }[]>`
      select payload from records where kind = 'announcement' order by id desc limit 1`;
    return r[0] ? cleanAnnouncement(r[0].payload) : DEFAULT_ANNOUNCEMENT;
  } catch {
    return DEFAULT_ANNOUNCEMENT;
  }
}

/** Live read for the dashboard. */
export const getAnnouncementFresh = read;

/** Cached for the storefront layout (every page), refreshed every 30 seconds. */
export const getAnnouncement = unstable_cache(read, ["announcement-bar"], { revalidate: 30 });

export async function saveAnnouncement(a: Announcement): Promise<void> {
  await sql`insert into records (kind, payload) values ('announcement', ${jsonb(a as unknown as Record<string, unknown>)})`;
}

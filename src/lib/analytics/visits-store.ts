import "server-only";
import { sql } from "@/lib/db/client";
import type { ReferrerSource } from "./referrer";
import type { VisitEventType } from "./track-visit";

export interface RecordVisitEventInput {
  visitorId: string;
  type: VisitEventType;
  path?: string;
  productSlug?: string;
  /** Small extra fact for the richer events. Needs the `detail` column (additive migration). */
  detail?: string;
  country?: string | null;
  region?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  userAgent?: string | null;
  referrerSource: ReferrerSource;
  referrerHost?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
}

/** Upserts the visit (only `last_seen` is overwritten on a repeat visit
 * — first_seen/landing_path/referrer_source/utm_* describe how the
 * visit BEGAN and must never be clobbered by a later page view, e.g. an
 * Instagram-referred visitor browsing five more pages should still show
 * "social", not whatever document.referrer is by page five: your own
 * site) and appends one event row, in one transaction. */
export async function recordVisitEvent(input: RecordVisitEventInput): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`
      insert into visits (
        id, country, region, city, latitude, longitude, landing_path, referrer_source,
        referrer_host, utm_source, utm_medium, utm_campaign, user_agent
      ) values (
        ${input.visitorId}, ${input.country ?? null}, ${input.region ?? null}, ${input.city ?? null},
        ${input.latitude ?? null}, ${input.longitude ?? null},
        ${input.path ?? "/"}, ${input.referrerSource}, ${input.referrerHost ?? null},
        ${input.utmSource ?? null}, ${input.utmMedium ?? null}, ${input.utmCampaign ?? null},
        ${input.userAgent ?? null}
      )
      on conflict (id) do update set last_seen = now()
    `;
    // Plain events keep using the original columns only, so they work before and after the update.
    if (input.detail === undefined) {
      await tx`
        insert into visit_events (visit_id, type, path, product_slug)
        values (${input.visitorId}, ${input.type}, ${input.path ?? null}, ${input.productSlug ?? null})
      `;
    } else {
      await tx`
        insert into visit_events (visit_id, type, path, product_slug, detail)
        values (${input.visitorId}, ${input.type}, ${input.path ?? null}, ${input.productSlug ?? null}, ${input.detail})
      `;
    }
  });
}

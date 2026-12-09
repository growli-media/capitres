import "server-only";
import { sql } from "@/lib/db/client";
import { appendRecord } from "@/lib/server/records";
import { setProductArchived } from "@/lib/admin/products";
import { isProductMode, type ProductMode } from "./product-mode-shared";

/** Latest recorded mode per product slug. */
export async function readRecordedModes(): Promise<Map<string, ProductMode>> {
  const rows = await sql<{ slug: string; mode: string }[]>`
    select distinct on (payload->>'slug') payload->>'slug' as slug, payload->>'mode' as mode
    from records where kind = 'product-mode'
    order by payload->>'slug', id desc`.catch(() => []);
  const out = new Map<string, ProductMode>();
  for (const r of rows) if (r.slug && isProductMode(r.mode)) out.set(r.slug, r.mode);
  return out;
}

/** Changes how one product is sold. Touches only the archived flag and adds a record: no other field of the product. */
export async function setProductMode(id: string, slug: string, mode: ProductMode): Promise<void> {
  await appendRecord("product-mode", { slug, mode });
  await setProductArchived(id, mode !== "live" && mode !== "preorder");
}

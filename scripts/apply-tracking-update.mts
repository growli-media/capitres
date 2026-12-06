/**
 * Applies ONLY the additive visit-tracking update (nothing else from schema.sql, no seeding):
 *   - adds the empty text column visit_events.detail
 *   - widens the allowed visit_events.type list (the original three stay allowed)
 * Runs in one transaction, prints the row counts before and after, and refuses to commit if they differ.
 *
 * Usage:  vercel env pull .env.local && npx tsx scripts/apply-tracking-update.mts
 */
import postgres from "postgres";

try {
  process.loadEnvFile(".env.local");
} catch {
  // DATABASE_URL may already be in the environment
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}
const sql = postgres(url, { max: 1 });

const count = async (tx: postgres.TransactionSql) => {
  const [e] = await tx`select count(*)::int as n from visit_events`;
  const [v] = await tx`select count(*)::int as n from visits`;
  const [o] = await tx`select count(*)::int as n from orders`;
  return { events: e.n, visits: v.n, orders: o.n };
};

try {
  await sql.begin(async (tx) => {
    const before = await count(tx);
    await tx`ALTER TABLE visit_events ADD COLUMN IF NOT EXISTS detail text`;
    await tx`ALTER TABLE visit_events DROP CONSTRAINT IF EXISTS visit_events_type_check`;
    await tx`ALTER TABLE visit_events ADD CONSTRAINT visit_events_type_check CHECK (type IN (
      'page_view','product_view','add_to_cart','remove_from_cart','cart_open','click','scroll','leave',
      'form_submit','checkout_submit','search','popup_shown','popup_closed','popup_signup'))`;
    const after = await count(tx);
    console.log("before", before, "after", after);
    if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error("Row counts changed: rolled back.");
  });
  console.log("Done. Tracking update applied.");
} finally {
  await sql.end();
}

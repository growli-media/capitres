import { NextResponse } from "next/server";
import { listActiveDiscounts } from "@/lib/discounts";

/** The automatic discounts running right now, so the cart can show the same delivery price checkout will charge.
 * Checkout always asks again on the server. */
export async function GET() {
  const discounts = await listActiveDiscounts().catch(() => []);
  return NextResponse.json({ discounts }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" } });
}

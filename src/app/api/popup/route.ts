import { NextRequest, NextResponse } from "next/server";
import { getPopupSettings } from "@/lib/popup/settings";
import { catalog } from "@/lib/catalog";

/** Public: should the signup popup show, and how. Never returns anything private. */
export async function GET(request: NextRequest) {
  const s = await getPopupSettings();
  const headers = { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" };
  if (!s.enabled) return NextResponse.json({ enabled: false }, { headers });

  const slug = request.nextUrl.searchParams.get("slug");
  let productName: Record<string, string> | null = null;
  let image: string | null = null;
  if (slug) {
    const p = await catalog.getProduct(slug).catch(() => null);
    if (p) {
      productName = { en: p.title.en, ar: p.title.ar, ku: p.title.ku };
      const first = p.images[0]?.src;
      image = !first ? null : typeof first === "string" ? first : first.src;
    }
  }
  return NextResponse.json(
    { enabled: true, design: s.design, delaySeconds: s.delaySeconds, percent: s.percent, emailMode: s.emailMode, phoneMode: s.phoneMode, shopPages: s.shopPages, productName, image },
    { headers },
  );
}

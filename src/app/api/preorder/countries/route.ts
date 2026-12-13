import { NextRequest, NextResponse } from "next/server";
import { getGesCountries } from "@/lib/shipping/ges";
import { localizedCountryName } from "@/lib/content";

/** The countries a pre-order can be shipped to (the same list the shop checkout uses), named in the page's language. */
export async function GET(request: NextRequest) {
  const locale = request.nextUrl.searchParams.get("locale") ?? "en";
  try {
    const raw = await getGesCountries();
    const list = raw
      .map((c) => ({ name: c.countryName, label: localizedCountryName(c.countryCode, locale, c.countryName) }))
      .sort((a, b) => a.label.localeCompare(b.label, locale));
    return NextResponse.json({ countries: list });
  } catch {
    return NextResponse.json({ error: "countries" }, { status: 502 });
  }
}

import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { CURRENCY_COOKIE } from "./lib/currency/cookie";
import { detectCurrencyFromCountry } from "./lib/currency/geo";
import { VISITOR_COOKIE, VISITOR_COOKIE_MAX_AGE } from "./lib/analytics/visitor-cookie";

const intlMiddleware = createMiddleware(routing);

/** WhatsApp / ManyChat can hand the private link over in a mangled shape: the whole "ar/o?c=CODE" squeezed into one encoded
 * piece, or only the bare code. Both are turned back into the real private-link address. */
function fixPrivateLink(request: NextRequest): NextResponse | null {
  let path = request.nextUrl.pathname;
  try { path = decodeURIComponent(path); } catch { return null; }
  const wrapped = path.match(/^\/(en|ar|ku)\/o\?c=([A-Za-z0-9]{12})\/?$/);
  if (wrapped && request.nextUrl.pathname !== path.replace("?", "%3F") && /%2F|%3F|%3D/i.test(request.nextUrl.pathname)) return NextResponse.redirect(new URL(`/${wrapped[1]}/o?c=${wrapped[2]}`, request.url));
  const bare = path.match(/^\/([A-Za-z0-9]{12})\/?$/);
  if (bare) return NextResponse.redirect(new URL(`/ar/o?c=${bare[1]}`, request.url));
  return null;
}

export default function proxy(request: NextRequest) {
  const fixed = fixPrivateLink(request);
  if (fixed) return fixed;
  const response = intlMiddleware(request);

  // Default display currency, first visit only — never overwrite a choice
  // the customer already made via the currency switcher. Vercel's geo
  // header is only present once deployed; local dev always falls through
  // to detectCurrencyFromCountry's default.
  if (!request.cookies.has(CURRENCY_COOKIE)) {
    const country = request.headers.get("x-vercel-ip-country");
    const currency = detectCurrencyFromCountry(country);
    response.cookies.set(CURRENCY_COOKIE, currency, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  // Anonymous visitor id for the admin Analytics section (src/app/api/
  // track/route.ts, checkout's orders.visitor_id) — minted once, never
  // regenerated, httpOnly since nothing client-side reads or writes it.
  if (!request.cookies.has(VISITOR_COOKIE)) {
    response.cookies.set(VISITOR_COOKIE, crypto.randomUUID(), {
      path: "/",
      maxAge: VISITOR_COOKIE_MAX_AGE,
      sameSite: "lax",
      httpOnly: true,
    });
  }

  return response;
}

export const config = {
  // Skip API routes, the admin dashboard (its own non-localized area,
  // gated by src/app/admin/layout.tsx instead), Next internals and all
  // static files.
  matcher: "/((?!api|admin|_next|_vercel|.*\\..*).*)",
};

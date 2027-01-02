/** The visitor's answer to the cookie notice. Rejecting is kept in a cookie so the server can respect it too.
 * Only analytics and ads depend on it: cart, language, currency and checkout always work. */
export const CONSENT_COOKIE = "capitres_consent";
export const CONSENT_REJECTED = "no";

/** For the inline tracking scripts: true when this visitor said no. */
export const REJECTED_JS = `/(?:^|; )${CONSENT_COOKIE}=${CONSENT_REJECTED}(?:;|$)/.test(document.cookie)`;

export function analyticsRejected(): boolean {
  return typeof document !== "undefined" && new RegExp(`(?:^|; )${CONSENT_COOKIE}=${CONSENT_REJECTED}(?:;|$)`).test(document.cookie);
}

/** Stops the trackers already running on this page, and removes the cookies they left. */
export function rejectAnalytics() {
  document.cookie = `${CONSENT_COOKIE}=${CONSENT_REJECTED}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  const w = window as unknown as { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void; clarity?: (...a: unknown[]) => void };
  w.fbq?.("consent", "revoke");
  w.gtag?.("consent", "update", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  w.clarity?.("consent", false);
  w.clarity?.("stop");
  w.fbq = undefined;
  w.gtag = undefined;
  const host = window.location.hostname.replace(/^www\./, "");
  for (const c of document.cookie.split("; ")) {
    const name = c.split("=")[0];
    if (!/^(_fbp|_fbc|_clck|_clsk|_ga.*|_gcl.*)$/.test(name)) continue;
    document.cookie = `${name}=; path=/; max-age=0`;
    document.cookie = `${name}=; path=/; max-age=0; domain=.${host}`;
  }
}

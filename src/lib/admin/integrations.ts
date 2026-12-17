import "server-only";

/** Registry of every outside service and the keys that link it. Status comes only from WHETHER a key is set in this
 * deployment's environment. Values are never read into the page. */
export type Link = "linked" | "partial" | "not-linked";

export type Integration = {
  id: string;
  name: string;
  group: string;
  powers: string;
  /** Env vars needed for it to work (all must be set). */
  required: string[];
  /** Nice to have. */
  optional?: string[];
  /** Where in the code it is used (for the developer). */
  where: string;
  /** "planned" = nothing in the code yet, so never shown as linked. */
  planned?: boolean;
  note?: string;
};

export const INTEGRATIONS: Integration[] = [
  { id: "db", name: "Postgres database", group: "Core", powers: "Products, orders, team, carts, records.", required: ["DATABASE_URL"], where: "src/lib/db/client.ts" },
  { id: "session", name: "Admin sessions", group: "Core", powers: "Signed login cookie for the dashboard.", required: ["ADMIN_SESSION_SECRET"], where: "src/lib/admin/auth.ts" },
  { id: "site", name: "Site URL", group: "Core", powers: "Absolute links in emails, sitemaps and share links.", required: ["NEXT_PUBLIC_SITE_URL"], where: "src/lib/site.ts" },
  { id: "blob", name: "Vercel Blob storage", group: "Core", powers: "Image and file uploads from the admin.", required: ["BLOB_READ_WRITE_TOKEN"], where: "admin uploads" },
  { id: "wayl", name: "Wayl payments", group: "Payments", powers: "Checkout payment links and paid / failed status.", required: ["WAYL_API_TOKEN", "WAYL_WEBHOOK_SECRET"], optional: ["WAYL_BASE_URL", "WAYL_ENV"], where: "src/lib/payments/wayl.ts, api/webhooks/wayl, api/cron/sync-wayl-orders", note: "Pre-order deposits will use this too." },
  { id: "ges", name: "GES Express shipping", group: "Shipping", powers: "Live shipping rates at checkout.", required: ["GES_EXPRESS_TOKEN"], where: "api/shipping/rates" },
  { id: "resend", name: "Resend email", group: "Email", powers: "Order confirmations, password and code emails.", required: ["RESEND_API_KEY"], optional: ["RESEND_FROM_EMAIL"], where: "src/lib/email/resend.ts", note: "To be linked later." },
  { id: "cron", name: "Cron jobs", group: "Core", powers: "Scheduled order sync and visit cleanup.", required: ["CRON_SECRET"], where: "api/cron/*" },
  { id: "ga", name: "Google Analytics", group: "Marketing", powers: "Site traffic reports.", required: ["NEXT_PUBLIC_GA4_ID"], where: "analytics component" },
  { id: "gads", name: "Google Ads", group: "Marketing", powers: "Purchase conversion tracking.", required: ["NEXT_PUBLIC_GOOGLE_ADS_ID", "NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL"], where: "analytics component" },
  { id: "pixel", name: "Meta Pixel", group: "Marketing", powers: "Facebook and Instagram ad tracking in the browser.", required: [], optional: ["NEXT_PUBLIC_META_PIXEL_ID"], where: "analytics component", note: "Set in the dashboard under Growth → Meta Pixel." },
  { id: "capi", name: "Meta Conversions API", group: "Marketing", powers: "Server-side purchase events to Meta.", required: ["META_CAPI_ACCESS_TOKEN"], where: "src/lib/analytics" },
  { id: "clarity", name: "Microsoft Clarity", group: "Marketing", powers: "Session recordings and heatmaps.", required: ["NEXT_PUBLIC_CLARITY_ID"], where: "analytics component" },
  { id: "manychat", name: "ManyChat", group: "Marketing", powers: "WhatsApp and Instagram automations, mass-send of pre-order links.", required: ["MANYCHAT_API_KEY"], optional: ["MANYCHAT_BROADCAST_FLOW_NS", "MANYCHAT_RESTOCK_FLOW_NS"], where: "admin/manychat", note: "Mass messages need an approved WhatsApp template flow (MANYCHAT_BROADCAST_FLOW_NS) with the custom fields customer_name and broadcast_text." },
  { id: "bot", name: "Chatbot", group: "Planned", powers: "Answers customer questions on the site.", required: ["ANTHROPIC_API_KEY"], where: "not built yet", planned: true },
];

export type IntegrationStatus = Integration & { link: Link; missing: string[]; have: string[] };

export function integrationStatus(): IntegrationStatus[] {
  return INTEGRATIONS.map((i) => {
    const have = [...i.required, ...(i.optional ?? [])].filter((k) => !!process.env[k]);
    const missing = i.required.filter((k) => !process.env[k]);
    const link: Link = i.planned ? "not-linked" : missing.length === 0 ? "linked" : missing.length < i.required.length ? "partial" : "not-linked";
    return { ...i, link, missing, have };
  });
}

export type Endpoint = { path: string; methods: string[]; kind: "public" | "webhook" | "cron" | "dev"; what: string };

/** Every route under src/app/api, with what it does. Keep in step when a route is added. */
export const ENDPOINTS: Endpoint[] = [
  { path: "/api/checkout", methods: ["POST"], kind: "public", what: "Creates an order and the Wayl payment link." },
  { path: "/api/webhooks/wayl", methods: ["POST"], kind: "webhook", what: "Wayl tells us a payment succeeded or failed." },
  { path: "/api/cron/sync-wayl-orders", methods: ["GET"], kind: "cron", what: "Re-checks unpaid orders with Wayl." },
  { path: "/api/cron/prune-visits", methods: ["GET"], kind: "cron", what: "Deletes old visit rows." },
  { path: "/api/cart", methods: ["GET", "POST"], kind: "public", what: "Cart backup so it survives Android killing the page." },
  { path: "/api/shipping/rates", methods: ["POST"], kind: "public", what: "Shipping rates from GES Express." },
  { path: "/api/promo/validate", methods: ["GET"], kind: "public", what: "Checks a promo code." },
  { path: "/api/orders/[ref]", methods: ["GET"], kind: "public", what: "Order lookup by reference." },
  { path: "/api/reviews", methods: ["POST"], kind: "public", what: "Submit a product review." },
  { path: "/api/contact", methods: ["POST"], kind: "public", what: "Contact form messages." },
  { path: "/api/newsletter", methods: ["POST"], kind: "public", what: "Newsletter signup." },
  { path: "/api/notify", methods: ["POST"], kind: "public", what: "Back-in-stock requests." },
  { path: "/api/track", methods: ["POST"], kind: "public", what: "Visit and event tracking." },
  { path: "/api/mock-wayl", methods: ["POST"], kind: "dev", what: "Fake Wayl for local testing." },
];

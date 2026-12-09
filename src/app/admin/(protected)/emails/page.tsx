import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { listRecords } from "@/lib/server/records";
import EmailsView, { type EmailRow } from "./EmailsView";

export const metadata: Metadata = { title: "Emails" };
export const dynamic = "force-dynamic";

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Everyone who left an email: the footer newsletter form and the signup popup. One row per email (oldest signup
 * kept as the date, the popup code attached if they have one). Read-only: nothing here changes any data. */
export default async function EmailsPage() {
  await requirePermission("contact_messages");
  const records = await listRecords("newsletter", 20000).catch(() => []);
  const byEmail = new Map<string, EmailRow>();
  // records come newest first; walk oldest first so the first signup wins
  for (const r of [...records].reverse()) {
    const email = str(r.payload.email).trim().toLowerCase();
    const wa = str(r.payload.phone).trim();
    if (!email && !wa) continue;
    const id = email || `wa:${wa}`; // signups that left only a WhatsApp number are kept too
    const popup = str(r.payload.source) === "popup";
    const cur = byEmail.get(id);
    if (!cur) {
      byEmail.set(id, {
        email,
        date: r.createdAt,
        sources: [popup ? "popup" : "form"],
        code: str(r.payload.code),
        phone: str(r.payload.phone),
        product: str(r.payload.productSlug),
        locale: str(r.payload.locale),
      });
    } else {
      const s = popup ? "popup" : "form";
      if (!cur.sources.includes(s)) cur.sources.push(s);
      if (!cur.code) cur.code = str(r.payload.code);
      if (!cur.phone) cur.phone = str(r.payload.phone);
      if (!cur.product) cur.product = str(r.payload.productSlug);
    }
  }
  const rows = [...byEmail.values()].sort((a, b) => b.date.localeCompare(a.date));
  return <EmailsView rows={rows} />;
}

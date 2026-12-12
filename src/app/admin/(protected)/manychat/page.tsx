import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/permissions";
import { listContacts } from "@/lib/manychat/store";
import { isBroadcastMock } from "@/lib/manychat";
import ManychatTool from "./ManychatTool";

export const metadata: Metadata = { title: "ManyChat" };
export const dynamic = "force-dynamic";

export default async function ManychatPage() {
  await requirePermission("promo_codes");
  const contacts = await listContacts().catch(() => []);
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">ManyChat</h1>
      <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
        Upload a customer sheet (CSV), pick who you want, write a short message and send it on WhatsApp through ManyChat. A number that is already saved is never added twice, so you can upload a new sheet every day.
      </p>
      <div className="mt-6">
        <ManychatTool contacts={contacts} mock={isBroadcastMock()} />
      </div>
    </div>
  );
}

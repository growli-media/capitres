import type { Metadata } from "next";
import { getHubConfig } from "@/lib/ig/store";
import InstagramHubEditor from "./InstagramHubEditor";

export const metadata: Metadata = { title: "Instagram hub" };
export const dynamic = "force-dynamic";

export default async function InstagramHubPage() {
  const initial = await getHubConfig();
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Instagram hub</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
        The page that opens from the link in your Instagram bio: your buttons, in your order, with a live preview.
        Press Save and the live page updates within a minute.
      </p>
      <div className="mt-6">
        <InstagramHubEditor initial={initial} />
      </div>
    </div>
  );
}

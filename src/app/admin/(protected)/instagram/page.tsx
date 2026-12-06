import type { Metadata } from "next";
import { Wrench } from "@phosphor-icons/react/dist/ssr";
import InstagramHubEditor from "./InstagramHubEditor";

export const metadata: Metadata = { title: "Instagram hub" };

export default function InstagramHubPage() {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Instagram hub</h1>
        <span className="flex items-center gap-1.5 rounded-full bg-red-500/10 px-3 py-1 text-xs font-bold text-red-600 dark:bg-red-400/15 dark:text-red-300">
          <Wrench size={12} weight="bold" /> Under maintenance
        </span>
      </div>
      <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
        The page that opens from the link in your Instagram bio: your buttons, in your order, with a live preview.
        This is a working preview with sample content so you can see how it will feel; nothing is saved or published yet.
      </p>
      <div className="mt-6">
        <InstagramHubEditor />
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Copy, Check, WhatsappLogo } from "@phosphor-icons/react";
import { normalizeCode } from "@/lib/promo-normalize";

const MESSAGES = {
  en: (c: string) => `Your Capitres discount code:\n\n${c}\n\nAdd it in your cart or at checkout on capitres.com.`,
  ar: (c: string) => `كود الخصم الخاص بك من كابيترز:\n\n${c}\n\nأضفه في السلة أو عند الدفع على capitres.com`,
  ku: (c: string) => `کۆدی داشکاندنی تۆ لە کاپیترێس:\n\n${c}\n\nلە سەبەتە یان لە کاتی پارەدان لە capitres.com بینووسە.`,
} as const;

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / non-secure pages: select a hidden box and use the classic copy command.
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/** One tap to copy the code on its own (clean letters and numbers only, no hidden marks), or a ready message for WhatsApp. */
export default function CopyCode({ code, compact = false }: { code: string; compact?: boolean }) {
  const clean = normalizeCode(code);
  const [done, setDone] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const run = async (key: string, text: string) => {
    const ok = await copy(text);
    setFailed(!ok);
    setDone(ok ? key : null);
    if (ok) setTimeout(() => setDone((d) => (d === key ? null : d)), 2000);
  };

  const btn = "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300/70 bg-white/60 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white dark:border-slate-600/70 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-700";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" onClick={() => run("code", clean)} className={btn} aria-label={`Copy code ${clean}`}>
        {done === "code" ? <Check size={14} weight="bold" className="text-emerald-600" /> : <Copy size={14} />}
        {done === "code" ? "Copied" : "Copy code"}
      </button>
      {!compact &&
        (["en", "ar", "ku"] as const).map((l) => (
          <button key={l} type="button" onClick={() => run(l, MESSAGES[l](clean))} className={btn} aria-label={`Copy WhatsApp message in ${l}`}>
            {done === l ? <Check size={14} weight="bold" className="text-emerald-600" /> : <WhatsappLogo size={14} />}
            {done === l ? "Copied" : `Message ${l.toUpperCase()}`}
          </button>
        ))}
      {failed && <span className="text-xs text-red-600">Could not copy. Select the code and copy it by hand.</span>}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, X } from "@phosphor-icons/react";
import { parseContact } from "@/lib/contact";

/** Minimal "tell me when this sold-out size is back" popup. */
export default function NotifySize({
  productSlug,
  sizes,
}: {
  productSlug: string;
  sizes: string[];
}) {
  const t = useTranslations("product");
  const tA11y = useTranslations("a11y");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(sizes[0]);
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseContact(contact);
    if (!parsed) return setState("error");
    setState("sending");
    try {
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed, productSlug, locale, size }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 border border-ink px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
      >
        <Bell size={16} aria-hidden="true" />
        {t("notifySizeLink")}
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("notifyMe")}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/50 md:items-center"
        >
          <form
            onSubmit={submit}
            noValidate
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-paper p-6 pb-8 md:max-w-sm"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-display text-xl">{t("notifyMe")}</h2>
              <button
                type="button"
                aria-label={tA11y("closeMenu")}
                onClick={() => setOpen(false)}
                className="-me-2 flex h-10 w-10 cursor-pointer items-center justify-center hover:opacity-60"
              >
                <X size={20} />
              </button>
            </div>
            <p className="text-xs text-ink/70">{t("notifyPickSize")}</p>
            <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-label={t("notifyPickSize")}>
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={size === s}
                  onClick={() => setSize(s)}
                  className={`h-9 min-w-10 cursor-pointer border px-2.5 text-xs font-semibold transition-colors ${
                    size === s ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={contact}
              autoComplete="email"
              autoCapitalize="none"
              aria-label={t("notifyContactPlaceholder")}
              onChange={(e) => {
                setContact(e.target.value);
                if (state === "error") setState("idle");
              }}
              placeholder={t("notifyContactPlaceholder")}
              className="mt-4 h-11 w-full border border-line bg-white px-3 text-sm outline-none focus:border-ink"
            />
            <button
              type="submit"
              disabled={state === "sending" || state === "done"}
              className="btn btn-ink mt-3 h-11 w-full"
            >
              {t("notifyMe")}
            </button>
            <div aria-live="polite" className="mt-2 min-h-5 text-sm">
              {state === "done" && <p className="font-semibold text-green">{t("notifySuccess")}</p>}
              {state === "error" && <p className="text-danger">{t("notifyContactInvalid")}</p>}
            </div>
          </form>
        </div>
      )}
    </>
  );
}

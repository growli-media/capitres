"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Ruler } from "@phosphor-icons/react";
import { adviseSize, type Fit } from "@/lib/size-helper";

/** "Find my size": height + weight + fit → suggested size (in stock only). */
export default function SizeHelper({
  variants,
  onPick,
}: {
  variants: { size: string; inStock: boolean }[];
  onPick: (size: string) => void;
}) {
  const t = useTranslations("sizeHelper");
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [fit, setFit] = useState<Fit>("regular");
  const [picked, setPicked] = useState(false);
  const [shown, setShown] = useState(false);

  const advice = shown
    ? adviseSize({ heightCm: Number(height), weightKg: Number(weight), fit, variants })
    : null;
  const invalid = shown && !advice && variants.some((v) => v.inStock);

  const input =
    "h-11 w-full border border-line bg-transparent px-3 text-sm outline-none focus:border-ink";

  return (
    <div className="mt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 w-fit cursor-pointer items-center gap-2 border border-ink px-4 text-xs font-bold tracking-wide text-ink uppercase transition-colors hover:bg-ink hover:text-paper"
      >
        <Ruler size={16} aria-hidden="true" />
        {t("title")}
      </button>

      {open && (
        <div className="mt-3 max-w-sm border border-line p-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-ink/70">
              {t("height")}
              <input
                inputMode="numeric"
                value={height}
                onChange={(e) => {
                  setHeight(e.target.value.replace(/\D/g, "").slice(0, 3));
                  setShown(false);
                  setPicked(false);
                }}
                placeholder="175"
                className={`${input} mt-1`}
              />
            </label>
            <label className="text-xs text-ink/70">
              {t("weight")}
              <input
                inputMode="numeric"
                value={weight}
                onChange={(e) => {
                  setWeight(e.target.value.replace(/\D/g, "").slice(0, 3));
                  setShown(false);
                  setPicked(false);
                }}
                placeholder="70"
                className={`${input} mt-1`}
              />
            </label>
          </div>

          <p className="mt-4 text-xs text-ink/70">{t("fit")}</p>
          <div className="mt-1.5 flex gap-2" role="radiogroup" aria-label={t("fit")}>
            {(["snug", "regular", "relaxed"] as const).map((f) => (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={fit === f}
                onClick={() => {
                  setFit(f);
                  setShown(false);
                  setPicked(false);
                }}
                className={`h-9 flex-1 cursor-pointer border text-xs font-semibold transition-colors ${
                  fit === f ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"
                }`}
              >
                {t(f)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShown(true)}
            className="btn btn-ink mt-4 h-11 w-full"
          >
            {t("find")}
          </button>

          <div aria-live="polite" className="mt-3 text-sm">
            {invalid && <p className="text-danger">{t("invalid")}</p>}
            {advice && advice.suggested && (
              <div>
                <p className="font-semibold">{t("suggest", { size: advice.suggested })}</p>
                {advice.adjusted && (
                  <p className="mt-1 text-xs text-ink/70">
                    {t("adjusted", { ideal: advice.ideal, size: advice.suggested })}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onPick(advice.suggested!);
                    setPicked(true);
                  }}
                  className="mt-2 cursor-pointer text-xs font-bold underline underline-offset-4"
                >
                  {picked ? t("selected") : t("select", { size: advice.suggested })}
                </button>
              </div>
            )}
            {advice && !advice.suggested && <p>{t("none")}</p>}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink/55">{t("note")}</p>
        </div>
      )}
    </div>
  );
}

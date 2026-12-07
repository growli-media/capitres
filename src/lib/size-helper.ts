/** Rough "what size should I get" estimate from height + weight.
 * Guidance only — it picks a letter size from a general adult table, then
 * moves to the nearest size that is actually in stock. */

export const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"] as const;

export type Fit = "snug" | "regular" | "relaxed";

const norm = (s: string) => s.trim().toUpperCase().replace(/^XXL$/, "XXL").replace(/^2XL$/, "XXL");

export function sizeRank(size: string): number {
  return SIZE_ORDER.indexOf(norm(size) as (typeof SIZE_ORDER)[number]);
}

/** Upper weight bound (kg) for each step: XS, S, M, L, XL, XXL, 3XL. */
const WEIGHT_STEPS = [55, 65, 75, 85, 95, 105, 115];
/** Upper height bound (cm) for each step. */
const HEIGHT_STEPS = [160, 167, 174, 181, 188, 195, 202];

function stepOf(value: number, steps: number[]): number {
  const i = steps.findIndex((s) => value < s);
  return i === -1 ? steps.length : i;
}

export interface SizeAdvice {
  /** The size the body numbers point to, whether or not it exists/in stock. */
  ideal: string;
  /** The size to actually suggest (nearest available). */
  suggested: string | null;
  /** True when `suggested` differs from `ideal` because of stock/range. */
  adjusted: boolean;
}

export function adviseSize(opts: {
  heightCm: number;
  weightKg: number;
  fit: Fit;
  /** Sizes the product has, with whether each is in stock. */
  variants: { size: string; inStock: boolean }[];
}): SizeAdvice | null {
  const { heightCm, weightKg, fit, variants } = opts;
  if (!(heightCm >= 120 && heightCm <= 230) || !(weightKg >= 30 && weightKg <= 220)) return null;

  const w = stepOf(weightKg, WEIGHT_STEPS);
  const h = stepOf(heightCm, HEIGHT_STEPS);
  // Weight leads; height can nudge up by one when clearly taller.
  let idx = Math.max(w, h > w ? w + 1 : h);
  if (fit === "snug") idx -= 1;
  if (fit === "relaxed") idx += 1;
  idx = Math.min(Math.max(idx, 0), SIZE_ORDER.length - 1);
  const ideal = SIZE_ORDER[idx];

  const ranked = variants
    .map((v) => ({ ...v, rank: sizeRank(v.size) }))
    .filter((v) => v.rank >= 0 && v.inStock);
  if (ranked.length === 0) return { ideal, suggested: null, adjusted: false };

  // Nearest in-stock size; on a tie go larger (safer than too tight).
  ranked.sort((a, b) => Math.abs(a.rank - idx) - Math.abs(b.rank - idx) || b.rank - a.rank);
  const suggested = ranked[0].size;
  return { ideal, suggested, adjusted: norm(suggested) !== ideal };
}

/** Helper only makes sense when the product uses letter sizes. */
export function supportsSizeHelper(sizes: string[]): boolean {
  return sizes.filter((s) => sizeRank(s) >= 0).length >= 2;
}

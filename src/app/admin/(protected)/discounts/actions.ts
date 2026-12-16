"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteDiscount, saveDiscount, setDiscountEnabled } from "@/lib/discounts";
import { requirePermission } from "@/lib/admin/permissions";
import { logAdminActivity } from "@/lib/admin/activity";

export interface FormState { error?: string }

const day = (v: string, end: boolean) => (v ? `${v}T${end ? "23:59:59.999" : "00:00:00.000"}Z` : null);
const whole = (v: FormDataEntryValue | null) => {
  const raw = String(v ?? "").trim();
  if (!raw) return null;
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n > 0 ? n : NaN;
};

function parse(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim().slice(0, 100);
  if (!name) return { error: "Give the discount a name." } as const;
  const regionRaw = String(fd.get("region") ?? "");
  const region = regionRaw === "IQ" || regionRaw === "INTL" ? regionRaw : null;
  const minQty = whole(fd.get("minQty"));
  const minSubtotal = whole(fd.get("minSubtotal"));
  const shippingPercent = whole(fd.get("shippingPercent"));
  if (Number.isNaN(minQty) || Number.isNaN(minSubtotal)) return { error: "Minimums must be whole numbers greater than 0." } as const;
  if (shippingPercent === null || Number.isNaN(shippingPercent) || shippingPercent > 100) return { error: "Delivery discount must be a number from 1 to 100." } as const;
  const startsAt = day(String(fd.get("startsAt") ?? ""), false);
  const endsAt = day(String(fd.get("endsAt") ?? ""), true);
  if (startsAt && endsAt && endsAt < startsAt) return { error: "The end date can't be before the start date." } as const;
  return { name, enabled: fd.get("enabled") === "on", region, minQty, minSubtotal, shippingPercent, startsAt, endsAt } as const;
}

const refresh = () => revalidatePath("/admin/discounts");

export async function createDiscountAction(_p: FormState, fd: FormData): Promise<FormState> {
  await requirePermission("promo_codes");
  const parsed = parse(fd);
  if ("error" in parsed) return { error: parsed.error };
  const id = await saveDiscount(parsed);
  await logAdminActivity(`Created discount "${parsed.name}"`);
  refresh();
  redirect(`/admin/discounts/${id}/edit?created=1`);
}

export async function updateDiscountAction(id: string, _p: FormState, fd: FormData): Promise<FormState> {
  await requirePermission("promo_codes");
  const parsed = parse(fd);
  if ("error" in parsed) return { error: parsed.error };
  await saveDiscount({ ...parsed, id });
  await logAdminActivity(`Updated discount "${parsed.name}"`);
  refresh();
  return {};
}

export async function toggleDiscountAction(id: string, enabled: boolean): Promise<void> {
  await requirePermission("promo_codes");
  await setDiscountEnabled(id, enabled);
  await logAdminActivity(`${enabled ? "Switched on" : "Switched off"} discount ${id}`);
  refresh();
}

export async function deleteDiscountAction(id: string): Promise<void> {
  await requirePermission("promo_codes");
  await deleteDiscount(id);
  await logAdminActivity(`Deleted discount ${id}`);
  refresh();
  redirect("/admin/discounts?deleted=1");
}

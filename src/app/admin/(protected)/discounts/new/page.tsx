import type { Metadata } from "next";
import Link from "next/link";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { requirePermission } from "@/lib/admin/permissions";
import DiscountForm from "../DiscountForm";

export const metadata: Metadata = { title: "New discount" };

export default async function NewDiscountPage() {
  await requirePermission("promo_codes");
  return (
    <div>
      <Link href="/admin/discounts" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <CaretLeft size={14} aria-hidden="true" />
        Discounts
      </Link>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">New discount</h1>
      <DiscountForm />
    </div>
  );
}

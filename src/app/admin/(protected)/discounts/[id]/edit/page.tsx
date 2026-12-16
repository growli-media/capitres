import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { getDiscount } from "@/lib/discounts";
import { requirePermission } from "@/lib/admin/permissions";
import { CreatedToast } from "../../../components/CreatedToast";
import DiscountForm from "../../DiscountForm";

export const metadata: Metadata = { title: "Edit discount" };

export default async function EditDiscountPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("promo_codes");
  const { id } = await params;
  const discount = await getDiscount(id);
  if (!discount) notFound();
  return (
    <div>
      <CreatedToast param="created" message="Discount created" />
      <Link href="/admin/discounts" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
        <CaretLeft size={14} aria-hidden="true" />
        Discounts
      </Link>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{discount.name}</h1>
      <DiscountForm discount={discount} />
    </div>
  );
}

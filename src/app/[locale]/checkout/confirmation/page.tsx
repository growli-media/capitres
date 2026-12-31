import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { extractOrderRef } from "@/lib/orders/ref";
import ConfirmationClient from "@/components/checkout/ConfirmationClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("stepConfirm"), robots: { index: false } };
}

export default async function ConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  // Take the order ref even if the payment page tacked more onto the link
  // (for example "?ref=CPT-…?status=paid" or extra parameters of its own).
  const raw = Object.values(sp).flat().filter(Boolean).join(" ");
  const ref = extractOrderRef(raw);
  if (!ref) notFound();
  return <ConfirmationClient orderRef={ref} />;
}

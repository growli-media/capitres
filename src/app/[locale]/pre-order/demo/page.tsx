import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { title: "Private pre-order", robots: { index: false, follow: false } };

/** DEMO of the page a customer lands on from a private pre-order link. Stateless: the name, discount and days
 * come from the link itself; nothing is stored or checked. The real, one-per-customer version is not live yet. */
export default async function PreOrderDemoPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ n?: string; d?: string; e?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const name = (sp.n ?? "").slice(0, 30).trim() || "friend";
  const discount = Math.min(Number(sp.d) || 10000, 100000);
  const days = Math.min(Number(sp.e) || 7, 30);

  return (
    <main className="min-h-[80dvh] bg-gradient-to-b from-[#0f2230] to-[#06101a] px-5 py-20 text-white">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-xs font-semibold tracking-[0.35em] text-[#8FC7EF] uppercase">Capitres · Private access</p>
        <h1 className="mt-6 text-5xl leading-[1.05] font-black tracking-tight">{name}, this one is yours first.</h1>
        <p className="mx-auto mt-5 max-w-md text-white/70">
          The new drop is not public yet. Pre-order before anyone else and take{" "}
          <strong className="text-white">{discount.toLocaleString("en-US")} IQD off</strong>.
        </p>
        <div className="mx-auto mt-9 flex max-w-sm items-center gap-4 rounded-3xl border border-white/15 bg-white/10 p-4 text-start backdrop-blur-md">
          <div className="h-20 w-20 shrink-0 rounded-2xl bg-gradient-to-br from-[#2A4A61] to-[#1B3445]" />
          <div>
            <p className="font-semibold">Iraq 84 Jersey</p>
            <p className="text-sm text-white/60">Sizes S – XXL</p>
            <p className="mt-1 font-bold">
              {(75000 - discount).toLocaleString("en-US")} <span className="text-sm font-normal text-white/50 line-through">75,000</span> IQD
            </p>
          </div>
        </div>
        <p className="mt-6 text-sm text-[#8FC7EF]">Your link expires in {days} days</p>
        <Link href="/shop" className="mt-6 inline-flex h-14 items-center justify-center rounded-full bg-[#8FC7EF] px-10 text-base font-bold text-[#0B1620]">
          Pre-order now
        </Link>
        <p className="mt-10 text-xs text-white/40">Demo preview. Sample product and price.</p>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionNeedingCode } from "@/lib/admin/auth";
import { glassCard } from "../glass";
import AuthLogoMark from "../components/AuthLogoMark";
import UnlockForm from "./UnlockForm";

export const metadata: Metadata = { title: "Confirm it's you" };

export default async function UnlockPage() {
  if (!(await getSessionNeedingCode())) redirect("/admin/login");

  return (
    <div className="admin-gradient-bg relative flex min-h-dvh items-center justify-center overflow-hidden px-4">
      <div className="relative w-full max-w-sm">
        <div className="mb-8 text-center">
          <AuthLogoMark />
          <p className="text-2xl font-black tracking-tight text-slate-900">Confirm it&apos;s you</p>
          <p className="mt-1 text-sm text-slate-500">
            Once a month we ask for the 6-digit code from your authenticator app.
          </p>
        </div>
        <div className={`rounded-3xl p-7 ${glassCard}`}>
          <UnlockForm />
        </div>
      </div>
    </div>
  );
}

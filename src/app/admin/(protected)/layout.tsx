import { redirect } from "next/navigation";
import { getSessionNeedingCode, isAuthenticated } from "@/lib/admin/auth";
import { getAbandonedCount } from "@/lib/admin/queries";
import { getPendingReviewsCount } from "@/lib/admin/reviews";
import { getAccessLevel } from "@/lib/admin/permissions";
import AdminShell from "./AdminShell";
import { AdminToastProvider } from "./components/AdminToastProvider";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAuthenticated())) {
    // Signed in but the 30-day authenticator re-check is due: code only.
    if (await getSessionNeedingCode()) redirect("/admin/unlock");
    redirect("/admin/login");
  }

  const [abandonedCount, pendingReviewsCount, access] = await Promise.all([
    getAbandonedCount(),
    getPendingReviewsCount(),
    getAccessLevel(),
  ]);
  const badgeCounts = {
    "/admin/abandoned": abandonedCount,
    "/admin/reviews": pendingReviewsCount,
  };

  return (
    <AdminToastProvider>
      <AdminShell badgeCounts={badgeCounts} access={access}>
        {children}
      </AdminShell>
    </AdminToastProvider>
  );
}

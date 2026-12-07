import { redirect } from "next/navigation";
import { getSession, getSessionNeedingCode, isAuthenticated } from "@/lib/admin/auth";
import { getUserById } from "@/lib/admin/users";
import { getAbandonedCount } from "@/lib/admin/queries";
import { getPendingReviewsCount } from "@/lib/admin/reviews";
import { getAccessLevel } from "@/lib/admin/permissions";
import { loadRates } from "@/lib/fx";
import AdminShell from "./AdminShell";
import { AdminToastProvider } from "./components/AdminToastProvider";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await loadRates();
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
  // Read-only: who is signed in, for the avatar menu.
  const session = await getSession();
  const user = session && session.kind === "user" ? await getUserById(session.id) : null;
  const profile = {
    name: user ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email : "Admin",
    email: user?.email ?? null,
    role: user?.role ?? null,
  };
  const badgeCounts = {
    "/admin/abandoned": abandonedCount,
    "/admin/reviews": pendingReviewsCount,
  };

  return (
    <AdminToastProvider>
      <AdminShell badgeCounts={badgeCounts} access={access} profile={profile}>
        {children}
      </AdminShell>
    </AdminToastProvider>
  );
}

"use server";

import { redirect } from "next/navigation";
import { createUserSession, getSessionNeedingCode } from "@/lib/admin/auth";
import { getUserById, isLocked, recordFailedAttempt, resetFailedAttempts } from "@/lib/admin/users";
import { verifyTotpToken } from "@/lib/admin/totp";

/** The once-a-month authenticator re-check for an already signed-in
 * browser: code only, no password. Same lockout rules as the login. */
export async function unlockWithCode(
  _prevState: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const userId = await getSessionNeedingCode();
  if (!userId) redirect("/admin/login");

  const user = await getUserById(userId);
  if (!user || user.disabled || !user.totpSecret) redirect("/admin/login");
  if (isLocked(user)) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }

  const code = String(formData.get("code") ?? "");
  if (!verifyTotpToken(user.totpSecret, code)) {
    await recordFailedAttempt(userId);
    return { error: "Incorrect code." };
  }

  await resetFailedAttempts(userId);
  await createUserSession(userId, user.tokenVersion);
  redirect("/admin");
}

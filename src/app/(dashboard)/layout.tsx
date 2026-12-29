import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { signOutAction } from "@/features/identity/actions";
import { getProtectedRedirect, LOGIN_PATH } from "@/features/identity/auth-rules";
import { getSessionUser } from "@/features/identity/session";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const user = await getSessionUser();
  const redirectTo = getProtectedRedirect(Boolean(user));
  if (redirectTo || !user) {
    redirect(redirectTo ?? LOGIN_PATH);
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <span className="font-semibold">ZenStudy</span>
          <div className="flex items-center gap-4 text-sm">
            {user.email ? (
              <span className="text-neutral-600">{user.email}</span>
            ) : null}
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
              >
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

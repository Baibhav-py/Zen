import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getGuestRedirect } from "@/features/identity/auth-rules";
import { getSessionUser } from "@/features/identity/session";

export const dynamic = "force-dynamic";

export default async function AuthLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const user = await getSessionUser();
  const redirectTo = getGuestRedirect(Boolean(user));
  if (redirectTo) {
    redirect(redirectTo);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-16">
      {children}
    </main>
  );
}

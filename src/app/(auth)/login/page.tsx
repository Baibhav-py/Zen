import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { isDemoLoginAvailable } from "@/features/identity/demo";
import { getConfirmationMessage } from "@/features/identity/confirmation";
import { getSupabaseConfig } from "@/lib/supabase/config";

type LoginPageProps = Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const isConfigured = getSupabaseConfig() !== null;
  const demoConfigured = isDemoLoginAvailable();
  const noticeMessage = getConfirmationMessage(params.confirmation);

  return (
    <section aria-labelledby="login-heading">
      <p className="text-sm font-medium text-neutral-500">ZenStudy</p>
      <h1
        id="login-heading"
        className="mt-1 text-2xl font-semibold tracking-tight"
      >
        Log in
      </h1>
      <p className="mt-2 text-sm text-neutral-600">Continue your study cycle.</p>

      <LoginForm
        isConfigured={isConfigured}
        demoConfigured={demoConfigured}
        noticeMessage={noticeMessage}
      />

      <p className="mt-6 text-sm text-neutral-600">
        New to ZenStudy?{" "}
        <Link
          href="/register"
          className="font-medium text-neutral-900 underline underline-offset-2 hover:text-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Create an account
        </Link>
      </p>
    </section>
  );
}

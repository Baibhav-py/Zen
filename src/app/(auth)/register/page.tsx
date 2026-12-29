import Link from "next/link";
import { SignupForm } from "@/components/auth/signup-form";
import { getSupabaseConfig } from "@/lib/supabase/config";

export default function RegisterPage() {
  const isConfigured = getSupabaseConfig() !== null;

  return (
    <section aria-labelledby="register-heading">
      <p className="text-sm font-medium text-neutral-500">ZenStudy</p>
      <h1
        id="register-heading"
        className="mt-1 text-2xl font-semibold tracking-tight"
      >
        Create account
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        Sign up with your email and a password. You will be signed in right
        away.
      </p>

      <SignupForm isConfigured={isConfigured} />

      <p className="mt-6 text-sm text-neutral-600">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-neutral-900 underline underline-offset-2 hover:text-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        >
          Log in
        </Link>
      </p>
    </section>
  );
}

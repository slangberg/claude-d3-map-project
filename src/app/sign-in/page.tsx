import Link from "next/link";
import { redirect } from "next/navigation";
import { signInMethods } from "@/lib/auth";
import { getCurrentUser } from "@/lib/authz";
import { SignInForm } from "@/components/auth/SignInForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sign in" };

/** Only same-site paths, so ?next= can't redirect to another site. */
function safeNext(next: string | string[] | undefined): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next);

  const anyMethod = signInMethods.google || signInMethods.apple || signInMethods.emailPassword;

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link href="/" className="text-zinc-500 hover:text-zinc-300 text-xs uppercase tracking-widest transition-colors">
          ← Pinscape
        </Link>
        <div className="mt-4 border-2 border-zinc-800 bg-zinc-900 p-6">
          <h1 className="text-base font-black text-zinc-100 uppercase tracking-widest mb-1">Sign in</h1>
          <p className="text-xs text-zinc-500 mb-6">to create and edit your maps.</p>
          {anyMethod ? (
            <SignInForm methods={signInMethods} next={next} />
          ) : (
            <p className="text-xs text-amber-400">
              No sign-in methods are configured. Set GOOGLE_CLIENT_ID/SECRET, the APPLE_* variables, or
              AUTH_EMAIL_PASSWORD=true.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { signInMethods } from "@/lib/auth";
import { getCurrentUser } from "@/lib/authz";
import { SignInForm } from "@/components/auth/SignInForm";
import { AppHeader } from "@/components/common/AppHeader";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader>
        <ThemeToggle />
      </AppHeader>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="text-lg">Welcome to Pinscape</CardTitle>
            <CardDescription>Sign in to create and edit your maps.</CardDescription>
          </CardHeader>
          <CardContent>
            {anyMethod ? (
              <SignInForm methods={signInMethods} next={next} />
            ) : (
              <p className="text-sm text-warning">
                No sign-in methods are configured. Set GOOGLE_CLIENT_ID/SECRET, the APPLE_* variables, or
                AUTH_EMAIL_PASSWORD=true.
              </p>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

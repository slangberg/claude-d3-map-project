"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldError, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PasswordInput } from "@/components/common/PasswordInput";

interface SignInFormProps {
  methods: { google: boolean; apple: boolean; emailPassword: boolean };
  next: string;
}

export function SignInForm({ methods, next }: SignInFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mismatch = mode === "sign-up" && confirmPassword.length > 0 && confirmPassword !== password;

  const social = async (provider: "google" | "apple") => {
    setError(null);
    setPending(true);
    const { error } = await authClient.signIn.social({ provider, callbackURL: next });
    if (error) {
      setError(error.message ?? "Sign-in failed");
      setPending(false);
    }
  };

  const submitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "sign-up" && password !== confirmPassword) {
      // The field already shows "Passwords don't match"; send the user back to it.
      document.getElementById("confirm-password")?.focus();
      return;
    }
    setPending(true);
    const { error } =
      mode === "sign-up"
        ? await authClient.signUp.email({ name: name || email.split("@")[0], email, password })
        : await authClient.signIn.email({ email, password });
    if (error) {
      setError(error.message ?? "Sign-in failed");
      setPending(false);
      return;
    }
    router.push(next);
    router.refresh();
  };

  return (
    <FieldGroup className="gap-4">
      {(methods.google || methods.apple) && (
        <div className="flex flex-col gap-2">
          {methods.google && (
            <Button variant="outline" size="lg" disabled={pending} onClick={() => social("google")}>
              Continue with Google
            </Button>
          )}
          {methods.apple && (
            <Button variant="outline" size="lg" disabled={pending} onClick={() => social("apple")}>
              Continue with Apple
            </Button>
          )}
        </div>
      )}

      {methods.emailPassword && (
        <>
          {(methods.google || methods.apple) && <FieldSeparator>or</FieldSeparator>}
          <Tabs
            value={mode}
            onValueChange={(v) => {
              setMode(v as typeof mode);
              setConfirmPassword("");
              setError(null);
            }}
          >
            <TabsList className="w-full">
              <TabsTrigger value="sign-in">Sign in</TabsTrigger>
              <TabsTrigger value="sign-up">Create account</TabsTrigger>
            </TabsList>
          </Tabs>
          <form onSubmit={submitEmail}>
            <FieldGroup className="gap-4">
              {mode === "sign-up" && (
                <Field>
                  <FieldLabel htmlFor="name">Name</FieldLabel>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </Field>
              )}
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <PasswordInput
                  id="password"
                  label="Password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                />
              </Field>
              {mode === "sign-up" && (
                <Field data-invalid={mismatch || undefined}>
                  <FieldLabel htmlFor="confirm-password">Confirm password</FieldLabel>
                  <PasswordInput
                    id="confirm-password"
                    label="Confirm password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    aria-invalid={mismatch}
                    aria-describedby={mismatch ? "confirm-password-hint" : undefined}
                  />
                  {mismatch && <FieldError id="confirm-password-hint">Passwords don&rsquo;t match.</FieldError>}
                </Field>
              )}
              {error && <FieldError>{error}</FieldError>}
              <Button type="submit" size="lg" disabled={pending}>
                {pending && <Spinner />}
                {mode === "sign-up" ? "Create account" : "Sign in"}
              </Button>
            </FieldGroup>
          </form>
        </>
      )}

      {!methods.emailPassword && error && <FieldError>{error}</FieldError>}
    </FieldGroup>
  );
}

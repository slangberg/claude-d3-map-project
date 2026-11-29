"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";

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
    <div className="flex flex-col gap-3">
      {methods.google && (
        <Button variant="secondary" disabled={pending} onClick={() => social("google")}>
          Continue with Google
        </Button>
      )}
      {methods.apple && (
        <Button variant="secondary" disabled={pending} onClick={() => social("apple")}>
          Continue with Apple
        </Button>
      )}

      {methods.emailPassword && (
        <>
          {(methods.google || methods.apple) && (
            <p className="text-center text-[10px] uppercase tracking-widest text-zinc-600 my-1">or</p>
          )}
          <form onSubmit={submitEmail} className="flex flex-col gap-3">
            {mode === "sign-up" && (
              <Input id="name" label="Name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            )}
            <Input
              id="email"
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <PasswordInput
              id="password"
              label="Password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            />
            {mode === "sign-up" && (
              <PasswordInput
                id="confirm-password"
                label="Confirm password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={confirmPassword.length > 0 && confirmPassword !== password}
                aria-describedby={confirmPassword && confirmPassword !== password ? "confirm-password-hint" : undefined}
              />
            )}
            {mode === "sign-up" && confirmPassword && confirmPassword !== password && (
              <p id="confirm-password-hint" className="-mt-1 text-xs text-red-400">
                Passwords don&rsquo;t match.
              </p>
            )}
            <Button type="submit" disabled={pending}>
              {mode === "sign-up" ? "Create account" : "Sign in"}
            </Button>
          </form>
          <button
            type="button"
            className="text-xs text-zinc-500 hover:text-zinc-300"
            onClick={() => {
              setMode(mode === "sign-in" ? "sign-up" : "sign-in");
              setConfirmPassword("");
              setError(null);
            }}
          >
            {mode === "sign-in" ? "No account? Create one" : "Have an account? Sign in"}
          </button>
        </>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

interface UserMenuProps {
  name: string;
  email: string;
}

export function UserMenu({ name, email }: UserMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signOut = async () => {
    setBusy(true);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  const deleteAccount = async () => {
    const ok = window.confirm(
      "Delete your account? This permanently deletes all your maps, pins and uploaded images. It can't be undone.",
    );
    if (!ok) return;
    setBusy(true);
    setError(null);
    const { error } = await authClient.deleteUser();
    if (error) {
      setError(error.message ?? "Could not delete account. Sign in again and retry.");
      setBusy(false);
      return;
    }
    router.push("/");
    router.refresh();
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="border-2 border-zinc-700 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-300 hover:border-zinc-500 transition-colors max-w-48 truncate"
        aria-expanded={open}
      >
        {name}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-64 border-2 border-zinc-700 bg-zinc-900 p-3 z-20 flex flex-col gap-2">
          <p className="text-xs text-zinc-400 truncate" title={email}>
            {email}
          </p>
          <button
            onClick={signOut}
            disabled={busy}
            className="text-left text-xs font-bold uppercase tracking-widest text-zinc-200 hover:text-white disabled:opacity-40"
          >
            Sign out
          </button>
          <button
            onClick={deleteAccount}
            disabled={busy}
            className="text-left text-xs font-bold uppercase tracking-widest text-red-400 hover:text-red-300 disabled:opacity-40"
          >
            Delete account
          </button>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      )}
    </div>
  );
}

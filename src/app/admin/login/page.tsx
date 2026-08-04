"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);

  return (
    <form action={action} className="mx-auto mt-32 max-w-sm rounded-card border border-card-border bg-surface p-8">
      <h1 className="font-display text-2xl font-bold text-foreground">GVS Admin</h1>
      <input
        name="password"
        type="password"
        placeholder="Password"
        autoFocus
        className="mt-6 w-full rounded-btn border border-card-border bg-background px-4 py-3 text-sm text-foreground"
      />
      {error && <p className="mt-2 text-xs text-difficulty-hard">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-4 w-full rounded-btn bg-[linear-gradient(135deg,var(--gradient-cta-start),var(--gradient-cta-end))] py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}

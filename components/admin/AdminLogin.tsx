"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Logo from "@/components/Logo";

const input =
  "mt-1.5 h-12 w-full rounded-lg bg-white/10 px-4 text-base text-paper focus:bg-white/15 focus-visible:outline-neon";

export default function AdminLogin({ problems }: { problems: string[] }) {
  const ready = !problems.length;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shown, setShown] = useState(false); // the password can be read

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      if (res.ok) return router.refresh();
      setError((await res.json().catch(() => null))?.error ?? "Sign-in failed. Please try again.");
    } catch {
      setError("No connection. Please try again.");
    }
    setBusy(false);
  };

  return (
    <div className="grid min-h-[100svh] place-items-center px-4 py-10">
      <form method="post" onSubmit={submit} className="w-full max-w-[380px] rounded-xl bg-[#10201a] p-6 ring-1 ring-white/10 sm:p-8">
        <Logo size={36} />
        <h1 className="mt-4 font-display text-2xl font-semibold">Admin sign in</h1>
        {!ready && <p className="mt-3 text-sm text-paper/75">Sign-in is not set up yet. Missing or wrong: {problems.join(", ")}. Correct it in the site settings, then redeploy.</p>}
        <label className="mt-6 block text-sm font-medium">
          Email
          <input name="email" type="email" autoComplete="username" required maxLength={200} className={input} />
        </label>
        <label htmlFor="password" className="mt-4 block text-sm font-medium">Password</label>
        <div className="relative">
          <input id="password" name="password" type={shown ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} required maxLength={200} className={`${input} pr-14`} />
          <button
            type="button"
            onClick={() => setShown(!shown)}
            aria-label={shown ? "Hide password" : "Show password"}
            title={shown ? "Hide password" : "Show password"}
            className="absolute bottom-0 right-0 grid h-12 w-12 place-items-center rounded-lg text-paper/70 hover:text-paper focus-visible:outline-neon"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
              <circle cx="12" cy="12" r="3" />
              {shown && <path d="M4 20 20 4" />}
            </svg>
          </button>
        </div>
        <p role="alert" className="mt-3 min-h-5 text-sm text-[#ffb4a2]">{error}</p>
        <button disabled={busy || !ready} className="mt-2 h-12 w-full rounded-md bg-neon font-semibold text-night hover:bg-paper focus-visible:outline-neon disabled:opacity-60">
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </div>
  );
}

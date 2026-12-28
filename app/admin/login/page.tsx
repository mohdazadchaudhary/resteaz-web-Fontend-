"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, Utensils } from "lucide-react";
import OrgContact from "@/components/OrgContact";
import { adminApi } from "@/lib/adminApi";
import { getAuthToken, saveAuth } from "@/lib/auth";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (getAuthToken()) {
      router.replace("/admin");
    }
  }, [router]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await adminApi.login(username.trim(), password);
      saveAuth(response.token, response.user);
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-4 flex items-center justify-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-stone-900 text-white">
            <Utensils className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-stone-900">RestEaz</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400">
              Staff console
            </p>
          </div>
        </div>

        <form
          onSubmit={submit}
          className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-xl"
        >
          <div>
            <h1 className="text-lg font-bold tracking-tight text-stone-900">Sign in</h1>
            <p className="mt-1 text-xs text-stone-500">
              Admin, manager and kitchen accounts are managed by an administrator.
            </p>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-stone-600">Username</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-1 focus:ring-stone-500"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-stone-600">Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-1 focus:ring-stone-500"
            />
          </label>

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 py-2.5 text-xs font-bold text-white transition hover:bg-stone-700 disabled:opacity-50"
          >
            <LockKeyhole className="h-3.5 w-3.5" />
            {submitting ? "Signing in…" : "Sign in"}
          </button>

          <p className="text-center text-[10px] leading-relaxed text-stone-400">
            The first admin account comes from the backend
            <code className="mx-1 rounded bg-stone-100 px-1">ADMIN_USERNAME</code> /
            <code className="mx-1 rounded bg-stone-100 px-1">ADMIN_PASSWORD</code> configuration.
          </p>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-[11px] text-stone-500">
          <OrgContact />
          <a
            href="https://www.linkedin.com/in/mohdazadchaudhary5/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Developed by © Mohd Azad Chaudhary on LinkedIn (opens in a new tab)"
            className="rounded-sm font-semibold underline underline-offset-2 transition-colors hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
          >
            Developed by © Mohd Azad Chaudhary
          </a>
        </div>
      </div>
    </div>
  );
}

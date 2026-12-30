"use client";

import { t } from "@/lib/i18n";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crosshair, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { afterSignIn } from "@/lib/authRedirect";
import { GoogleSignIn } from "@/components/GoogleSignIn";
import { useAuthConfig } from "@/lib/useAuthConfig";

export default function LoginPage() {
  const router = useRouter();
  const { login, user: signedIn, isLoading } = useAuth();
  const config = useAuthConfig();
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Keep the "go back to" address when switching to the other form
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(window.location.search), []);
  // Nothing to do here for someone already signed in
  useEffect(() => {
    if (!isLoading && signedIn) router.replace(afterSignIn(signedIn.role));
  }, [isLoading, signedIn, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(emailOrUsername, password);
      router.push(afterSignIn(user.role));
    } catch (err) {
      setError(t(err instanceof ApiError ? err.message : "No connection. Check your internet and try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-obsidian-700 bg-obsidian-900 p-8 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ember-500">
            <Crosshair className="h-5 w-5 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">{t("Sign In")}</h1>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          {t("Access your E SPORTS Hub player hub, room credentials, and wallet.")}
        </p>

        <GoogleSignIn />

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300">
              {t("Email or Username")}
            </label>
            <input
              type="text"
              required
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="username"
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white focus:border-ember-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">
              {t("Password")}
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white focus:border-ember-500 focus:outline-none"
            />
            {config?.passwordReset && (
              <p className="mt-2 text-right text-xs">
                <Link href="/forgot-password" className="font-semibold text-ember-400 hover:underline">
                  {t("Forgot password?")}
                </Link>
              </p>
            )}
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember-500 py-3 text-sm font-bold text-white hover:bg-ember-600 disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("Sign In")}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          {t("New to E SPORTS Hub?")}{" "}
          <Link href={`/register${query}`} className="font-semibold text-ember-400 hover:underline">
            {t("Create player account")}
          </Link>
        </p>
      </div>
    </div>
  );
}

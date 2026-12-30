"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { t } from "@/lib/i18n";

const inputClass =
  "mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white focus:border-ember-500 focus:outline-none";

export default function ResetPasswordPage() {
  const { user, logout } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => setToken(new URLSearchParams(window.location.hash.slice(1)).get("token") ?? ""), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== again) return setError(t("The two passwords do not match"));
    setLoading(true);
    try {
      await apiFetch("/auth/reset-password", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ token, password }),
      });
      // The server ended every session, so drop this browser's too
      if (user) await logout();
      setDone(true);
    } catch (err) {
      setError(t(err instanceof ApiError ? err.message : "Something went wrong"));
    } finally {
      setLoading(false);
    }
  };

  const field = (label: string, value: string, set: (v: string) => void) => (
    <label className="block text-xs font-medium text-slate-300">
      {t(label)}
      <input
        type="password"
        required
        minLength={8}
        maxLength={100}
        autoComplete="new-password"
        value={value}
        onChange={(e) => set(e.target.value)}
        className={inputClass}
      />
    </label>
  );

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-obsidian-700 bg-obsidian-900 p-8 shadow-2xl">
        <h1 className="font-display text-2xl font-bold text-white">{t("Set a new password")}</h1>
        {done ? (
          <p role="status" className="mt-4 text-sm text-slate-300">
            {t("Your password was changed. Sign in with the new password.")}
          </p>
        ) : token === "" ? (
          <p role="alert" className="mt-4 text-sm text-rose-300">
            {t("This reset link is invalid or has expired")}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {field("Password (min 8 characters)", password, setPassword)}
            {field("Type the password again", again, setAgain)}
            {error && (
              <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading || !token}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember-500 py-3 text-sm font-bold text-white hover:bg-ember-600 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("Save password")}
            </button>
          </form>
        )}
        <p className="mt-6 flex justify-center gap-4 text-xs">
          <Link href="/login" className="font-semibold text-ember-400 hover:underline">
            {t("Back to sign in")}
          </Link>
          {!done && (
            <Link href="/forgot-password" className="text-slate-400 hover:underline">
              {t("Send a new link")}
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}

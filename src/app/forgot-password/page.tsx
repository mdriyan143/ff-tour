"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import { useAuthConfig } from "@/lib/useAuthConfig";
import { t } from "@/lib/i18n";

export default function ForgotPasswordPage() {
  const config = useAuthConfig();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await apiFetch("/auth/forgot-password", { method: "POST", skipAuth: true, body: JSON.stringify({ email }) });
      setSent(true);
    } catch (err) {
      setError(t(err instanceof ApiError ? err.message : "Something went wrong"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-obsidian-700 bg-obsidian-900 p-8 shadow-2xl">
        <h1 className="font-display text-2xl font-bold text-white">{t("Forgot password")}</h1>
        {sent ? (
          <p role="status" className="mt-4 text-sm text-slate-300">
            {t("If a player account uses this email, we sent a reset link. Check your inbox and spam folder.")}
          </p>
        ) : (
          <>
            <p className="mt-2 text-xs text-slate-400">{t("Enter your email and we will send you a link to set a new password.")}</p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block text-xs font-medium text-slate-300">
                {t("Email")}
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white focus:border-ember-500 focus:outline-none"
                />
              </label>
              {(error || config?.passwordReset === false) && (
                <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {error || t("Password reset by email is not set up")}
                </div>
              )}
              <button
                type="submit"
                disabled={loading || config?.passwordReset === false}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember-500 py-3 text-sm font-bold text-white hover:bg-ember-600 disabled:opacity-50"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("Send reset link")}
              </button>
            </form>
          </>
        )}
        <p className="mt-6 text-center text-xs">
          <Link href="/login" className="font-semibold text-ember-400 hover:underline">
            {t("Back to sign in")}
          </Link>
        </p>
      </div>
    </div>
  );
}

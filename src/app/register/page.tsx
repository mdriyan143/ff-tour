"use client";

import { t } from "@/lib/i18n";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trophy, Loader2 } from "lucide-react";
import { ApiError } from "@/lib/api";
import { afterSignIn } from "@/lib/authRedirect";
import { GoogleSignIn } from "@/components/GoogleSignIn";
import { useAuth } from "@/context/AuthContext";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    inGameName: "",
    freeFireUid: "",
    phone: "",
    referralCode: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Keep the "go back to" address when switching to the other form
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(window.location.search), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await register(form);
      router.push(afterSignIn(user.role));
    } catch (err) {
      setError(t(err instanceof ApiError ? err.message : "No connection. Check your internet and try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-lg items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-obsidian-700 bg-obsidian-900 p-8 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ember-500">
            <Trophy className="h-5 w-5 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            {t("Create Player Account")}
          </h1>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          {t("Link your Free Fire UID to join verified Bangladesh tournaments.")}
        </p>

        <GoogleSignIn />

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t("Username")}
              </label>
              <p className="text-[11px] text-slate-500">{t("Only English letters, numbers and _")}</p>
              <input
                type="text"
                required
                minLength={3}
                maxLength={30}
                pattern="[a-zA-Z0-9_]+"
                title={t("Only English letters, numbers and _")}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t("Email")}
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t("Free Fire IGN")}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={40}
                placeholder={t("e.g. BD_RafiOP")}
                value={form.inGameName}
                onChange={(e) => setForm({ ...form, inGameName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t("Free Fire UID")}
              </label>
              <input
                type="text"
                required
                pattern="[0-9]{6,15}"
                placeholder={t("6-15 digits")}
                value={form.freeFireUid}
                onChange={(e) => setForm({ ...form, freeFireUid: e.target.value })}
                className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 font-mono text-sm text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t("Phone (bKash/Nagad)")}
              </label>
              <input
                type="text"
                placeholder="01XXXXXXXXX"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                {t("Referral Code (Optional)")}
              </label>
              <input
                type="text"
                value={form.referralCode}
                onChange={(e) => setForm({ ...form, referralCode: e.target.value })}
                className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm uppercase text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              {t("Password (min 8 characters)")}
            </label>
            <input
              type="password"
              required
              minLength={8}
              maxLength={100}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
            />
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
            {t("Create Account")}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          {t("Already registered?")}{" "}
          <Link href={`/login${query}`} className="font-semibold text-ember-400 hover:underline">
            {t("Sign in")}
          </Link>
        </p>
      </div>
    </div>
  );
}

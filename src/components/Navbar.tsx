"use client";

import { t } from "@/lib/i18n";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Trophy,
  LayoutDashboard,
  ShieldAlert,
  Bell,
  LogOut,
  Menu,
  X,
  Wallet,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/lib/useWallet";
import { apiFetch, formatBDT } from "@/lib/api";
import { Toggles } from "@/components/Toggles";

export function Navbar() {
  const pathname = usePathname();
  const { user, isAdmin, logout, isLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: wallet } = useWallet();
  const { data: notifications } = useQuery({
    queryKey: ["notification-count"],
    queryFn: () => apiFetch<{ unreadCount: number }>("/notifications"),
    enabled: Boolean(user),
    refetchInterval: 30_000,
  });

  useEffect(() => setMobileOpen(false), [pathname]);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/tournaments", label: "Tournaments" },
    { href: "/leaderboard", label: "Leaderboard" },
    { href: "/announcements", label: "Announcements" },
    { href: "/help", label: "Rules & FAQ" },
    { href: "/support", label: "Support" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-obsidian-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1 px-3 sm:gap-2 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label={t("Menu")}
          aria-expanded={mobileOpen}
          className="-ml-1 flex h-10 w-8 shrink-0 items-center justify-center rounded-lg text-slate-200 md:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
        <Link href="/" className="mr-auto flex min-w-0 items-center md:mr-0">
          <img
            src="/logo.jpg"
            alt="E SPORTS Hub"
            width={600}
            height={122}
            className="logo-dark h-auto w-full max-w-[150px] rounded-md sm:max-w-[180px]"
          />
          <img
            src="/logo-light.png"
            alt="E SPORTS Hub"
            width={600}
            height={122}
            className="logo-light h-auto w-full max-w-[150px] rounded-md sm:max-w-[180px]"
          />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-white/[0.08] text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                {t(link.label)}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Toggles />
          {user ? (
            <>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-tactical-500/40 bg-tactical-500/10 px-3 py-2 text-xs font-semibold text-tactical-300 transition hover:bg-tactical-500/20"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {t("Admin Panel")}
                </Link>
              )}
              <Link
                href="/wallet"
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 font-mono text-sm font-bold text-emerald-300"
              >
                <Wallet className="h-4 w-4" />
                {wallet ? formatBDT(wallet.availableBalance) : "৳…"}
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-obsidian-850 px-3.5 py-2 text-sm font-semibold text-white transition hover:border-ember-500/50 hover:bg-obsidian-800"
              >
                <LayoutDashboard className="h-4 w-4 text-ember-400" />
                {user.username}
              </Link>
              <Link
                href="/dashboard?tab=notifications"
                aria-label={t("Notifications")}
                title={t("Notifications")}
                className="rounded-lg border border-white/[0.08] bg-obsidian-850 p-2 text-slate-300 transition hover:border-white/20 hover:text-white"
              >
                <Bell className="h-4 w-4" />
              </Link>
              <button
                onClick={logout}
                aria-label={t("Sign out")}
                title={t("Sign out")}
                className="rounded-lg border border-white/[0.08] bg-obsidian-850 p-2 text-slate-400 transition hover:border-rose-500/30 hover:text-rose-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : isLoading ? null : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-300 transition hover:text-white"
              >
                {t("Sign In")}
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-ember-500 to-ember-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-ember-500/20 transition hover:brightness-110"
              >
                <Trophy className="h-4 w-4" />
                {t("Join Arena")}
              </Link>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1 md:hidden">
          <Toggles />
          {user ? (
            <>
              <Link
                href="/wallet"
                aria-label={t("Balance")}
                className="flex h-10 items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 font-mono text-sm font-bold text-emerald-300"
              >
                <Wallet className="hidden h-4 w-4 min-[360px]:block" />
                {wallet ? formatBDT(wallet.availableBalance) : "৳…"}
              </Link>
              <Link
                href="/dashboard?tab=notifications"
                aria-label={t("Notifications")}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-obsidian-700 text-slate-200"
              >
                <Bell className="h-5 w-5" />
                {Boolean(notifications?.unreadCount) && (
                  <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-ember-500" />
                )}
              </Link>
            </>
          ) : isLoading ? null : (
            <Link href="/login" className="flex h-10 items-center rounded-full bg-ember-500 px-3 text-sm font-bold text-white">
              {t("Sign In")}
            </Link>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="max-h-[calc(100dvh-8rem)] overflow-y-auto border-t border-obsidian-700 bg-obsidian-900 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-obsidian-800"
              >
                {t(link.label)}
              </Link>
            ))}
            <div className="my-2 border-t border-obsidian-700" />
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-obsidian-800 px-3 py-2.5 text-sm font-semibold text-white"
                >
                  {t("My Profile & Teams (")}{user.username})
                </Link>
                <Link
                  href="/dashboard?tab=notifications"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200"
                >
                  {t("Notifications")}
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-tactical-500/10 px-3 py-2.5 text-sm font-semibold text-tactical-400"
                  >
                    {t("Admin Dashboard")}
                  </Link>
                )}
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-rose-400"
                >
                  {t("Sign Out")}
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-obsidian-700 py-2.5 text-center text-sm font-medium text-white"
                >
                  {t("Sign In")}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-ember-500 py-2.5 text-center text-sm font-bold text-white"
                >
                  {t("Register")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Trophy,
  Wallet,
  Users,
  Settings,
  MessageCircle,
  ArrowLeft,
  ShieldAlert,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isAdmin, isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-obsidian-950 text-slate-400">
        Verifying admin session...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian-950 px-4 text-center">
        <ShieldAlert className="h-12 w-12 text-rose-500" />
        <h1 className="mt-4 font-display text-2xl font-bold text-white">
          Admin Access Required
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          You must sign in with an authorized staff account to access E SPORTS Hub Admin.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-ember-500 px-5 py-2.5 text-sm font-bold text-white"
          >
            Sign In
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-obsidian-700 px-5 py-2.5 text-sm font-semibold text-slate-300"
          >
            Back to Player Site
          </Link>
        </div>
      </div>
    );
  }

  const navItems = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/tournaments", label: "Tournaments & Matches", icon: Trophy },
    { href: "/admin/finance", label: "Finance & Payouts", icon: Wallet },
    { href: "/admin/users", label: "Users & Teams", icon: Users },
    { href: "/admin/support", label: "Support Inbox", icon: MessageCircle },
    { href: "/admin/settings", label: "Modes & Scoring", icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-obsidian-950 text-slate-100">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform border-r border-obsidian-800 bg-obsidian-900 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-obsidian-800 px-5">
          <div>
            <img src="/logo.jpg" alt="E SPORTS Hub admin" width={600} height={122} className="logo-dark h-auto w-36 rounded-md" />
            <img src="/logo-light.png" alt="E SPORTS Hub admin" width={600} height={122} className="logo-light h-auto w-36 rounded-md" />
            <p className="text-[10px] uppercase tracking-wider text-slate-400">
              {user.role.replace(/_/g, " ")}
            </p>
          </div>
          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        <nav className="space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-tactical-500/15 text-tactical-300"
                    : "text-slate-300 hover:bg-obsidian-850 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 w-full border-t border-obsidian-800 p-4">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-400 hover:bg-obsidian-850 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Player Site
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-obsidian-800 bg-obsidian-900/60 px-4 lg:px-8">
          <button
            className="rounded-lg border border-obsidian-700 p-2 lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="text-xs text-slate-400">
            Signed in as <strong className="text-white">{user.username}</strong>
          </div>
          <Link
            href="/admin/tournaments/new"
            className="rounded-lg bg-ember-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-ember-600"
          >
            + New Tournament
          </Link>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

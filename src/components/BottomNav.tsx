"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ClipboardList, Headset, Menu, User, Wallet } from "lucide-react";

const items = [
  { href: "/matches", label: "My Matches", icon: ClipboardList },
  { href: "/leaderboard", label: "Results", icon: BarChart3 },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/dashboard", label: "Profile", icon: User },
];

const itemClass = "flex flex-col items-center justify-center gap-1 text-[11px] font-semibold";

export function BottomNav() {
  const pathname = usePathname() ?? "";
  if (pathname.startsWith("/admin")) return null;

  return (
    <div className="md:hidden">
      {!pathname.startsWith("/support") && (
        <Link
          href="/support"
          aria-label="Support"
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-ember-500 text-white shadow-lg shadow-black/40"
        >
          <Headset className="h-7 w-7" />
        </Link>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-obsidian-700 bg-obsidian-900 pb-[env(safe-area-inset-bottom)]">
        <div className="grid h-16 grid-cols-5">
          {/* The menu itself lives in the header */}
          <button onClick={() => window.dispatchEvent(new Event("toggle-menu"))} className={`${itemClass} text-slate-400`}>
            <Menu className="h-5 w-5" />
            Menu
          </button>
          {items.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`${itemClass} ${active ? "text-ember-400" : "text-slate-400"}`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

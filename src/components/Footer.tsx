"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crosshair } from "lucide-react";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-obsidian-800 bg-obsidian-950 py-12 text-sm text-slate-400">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2 text-white">
            <Crosshair className="h-5 w-5 text-ember-500" />
            <span className="font-display text-base font-bold">FF TOUR BD</span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Bangladesh&apos;s competitive Free Fire tournament platform. Verified
            lobbies, anti-overbooking slot engine, and transparent BDT prize
            payouts.
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-white">Compete</h3>
          <ul className="mt-3 space-y-2 text-xs">
            <li>
              <Link href="/tournaments" className="hover:text-ember-400">
                Explore Tournaments
              </Link>
            </li>
            <li>
              <Link href="/tournaments?isFree=true" className="hover:text-ember-400">
                Free Daily Matches
              </Link>
            </li>
            <li>
              <Link href="/leaderboard" className="hover:text-ember-400">
                Top Players & Rankings
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-white">Player Hub</h3>
          <ul className="mt-3 space-y-2 text-xs">
            <li>
              <Link href="/dashboard" className="hover:text-ember-400">
                My Registrations & Room ID
              </Link>
            </li>
            <li>
              <Link href="/dashboard?tab=wallet" className="hover:text-ember-400">
                Wallet & Withdrawals
              </Link>
            </li>
            <li>
              <Link href="/announcements" className="hover:text-ember-400">
                Official Notices
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-white">Support & Legal</h3>
          <ul className="mt-3 space-y-2 text-xs">
            <li>
              <Link href="/help" className="hover:text-ember-400">
                FAQ & Scoring Rules
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-ember-400">
                Terms & Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-ember-400">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-7xl border-t border-obsidian-800/80 px-4 pt-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} FF TOUR BD. All times in Asia/Dhaka (BST).
      </div>
    </footer>
  );
}

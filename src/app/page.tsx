"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Flame,
  Trophy,
  ShieldCheck,
  Zap,
  ChevronRight,
  Megaphone,
  Medal,
  UserPlus,
  KeyRound,
  Gamepad2,
} from "lucide-react";
import { MobileHome } from "@/components/MobileHome";
import { apiFetch, formatBDT, formatDhakaDate } from "@/lib/api";
import { TournamentCard, type TournamentCardItem } from "@/components/TournamentCard";

interface AnnouncementItem {
  _id: string;
  title: string;
  body: string;
  priority: string;
  isPinned: boolean;
  createdAt: string;
}

interface TopPlayerItem {
  _id: string;
  inGameName: string;
  freeFireUid: string;
  userId?: { username: string; isVerified: boolean };
  stats: {
    matchesPlayed: number;
    wins: number;
    totalKills: number;
    totalPoints: number;
    totalPrizeWon: number;
  };
}

interface GameModeItem {
  _id: string;
  code: string;
  name: string;
  description: string;
  teamSize: number;
  defaultSlotsPerLobby: number;
}

export default function HomePage() {
  const { data: tournaments = [], isLoading: loadingTournaments } = useQuery({
    queryKey: ["home-tournaments"],
    queryFn: () => apiFetch<TournamentCardItem[]>("/tournaments?limit=12"),
  });

  const { data: modes = [] } = useQuery({
    queryKey: ["game-modes"],
    queryFn: () => apiFetch<GameModeItem[]>("/game-modes"),
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ["home-announcements"],
    queryFn: () => apiFetch<AnnouncementItem[]>("/announcements"),
  });

  const { data: topPlayers = [] } = useQuery({
    queryKey: ["home-top-players"],
    queryFn: () => apiFetch<TopPlayerItem[]>("/users/top-players"),
  });

  const featured = tournaments.filter((t) => t.status === "registration_open").slice(0, 3);
  const freeMatches = tournaments.filter((t) => t.entryFee === 0).slice(0, 3);

  return (
    <>
    <div className="md:hidden">
      <MobileHome />
    </div>
    <div className="hidden space-y-20 pb-20 md:block">
      {/* Esports Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.06] bg-gradient-to-b from-obsidian-900 via-obsidian-950 to-obsidian-950 py-16 sm:py-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(249,115,22,0.16),_transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_rgba(6,182,212,0.10),_transparent_50%)]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-ember-500/30 bg-ember-500/10 px-4 py-1.5 text-xs font-semibold text-ember-300">
              <Flame className="h-3.5 w-3.5 text-ember-400" />
              Bangladesh&apos;s Premier Free Fire Tournament Platform
            </div>
            <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-white sm:text-6xl sm:leading-[1.08]">
              Drop In. Claim Your Slot.{" "}
              <span className="bg-gradient-to-r from-ember-400 via-amber-300 to-ember-500 bg-clip-text text-transparent">
                Win Real BDT.
              </span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
              Compete in daily free matches, paid Duo &amp; Squad showdowns, and
              multi-round Bangladesh championships with live anti-overbooking slot
              grids and transparent BDT wallet payouts.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                href="/tournaments"
                className="btn-esports inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-ember-500 to-ember-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-ember-500/25"
              >
                <Trophy className="h-4 w-4" />
                Explore Tournaments
              </Link>
              <Link
                href="/tournaments?isFree=true"
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-obsidian-850 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-tactical-500/50 hover:bg-obsidian-800"
              >
                <Zap className="h-4 w-4 text-tactical-400" />
                Join Free Matches
              </Link>
            </div>
          </div>

          {/* 3-Step Player Onboarding / Trust Strip */}
          <div className="mt-14 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.07] bg-obsidian-900/80 p-5 backdrop-blur-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                <UserPlus className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 font-display text-base font-bold text-white">
                1. Link UID &amp; Pick a Match
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Register with your Free Fire UID. Atomic slot locking guarantees
                your team&apos;s seat with zero overbooking.
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-obsidian-900/80 p-5 backdrop-blur-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-tactical-500/10 text-tactical-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 font-display text-base font-bold text-white">
                2. Unlock Room ID Safely
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Room ID &amp; password unlock only for confirmed participants in
                your dashboard at the scheduled release time.
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-obsidian-900/80 p-5 backdrop-blur-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 font-display text-base font-bold text-white">
                3. Audited BDT Payouts
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Verified match rankings credit your wallet ledger automatically
                for instant bKash, Nagad, or Rocket withdrawal.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Registration Open / Featured */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Registration Open
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Lock your lobby slot before capacity fills up.
            </p>
          </div>
          <Link
            href="/tournaments"
            className="inline-flex items-center gap-1 text-sm font-semibold text-ember-400 transition hover:text-ember-300"
          >
            View all <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingTournaments ? (
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-2xl border border-white/[0.06] bg-obsidian-900"
              />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-white/[0.06] bg-obsidian-900 p-10 text-center text-sm text-slate-400">
            No open tournaments right now. Check back soon or explore upcoming matches.
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((t) => (
              <TournamentCard key={t._id} tournament={t} />
            ))}
          </div>
        )}
      </section>

      {/* Free Matches Spotlight */}
      {freeMatches.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Free Daily Matches
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Zero entry fee — compete, climb the leaderboard, and win rewards.
              </p>
            </div>
            <Link
              href="/tournaments?isFree=true"
              className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-400 transition hover:text-emerald-300"
            >
              All free matches <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {freeMatches.map((t) => (
              <TournamentCard key={t._id} tournament={t} />
            ))}
          </div>
        </section>
      )}

      {/* Supported Game Modes */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <Gamepad2 className="h-6 w-6 text-ember-400" />
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Competitive Game Modes
          </h2>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {modes.map((m) => (
            <Link
              key={m._id}
              href={`/tournaments?mode=${m.code}`}
              className="group rounded-2xl border border-white/[0.07] bg-obsidian-900 p-5 transition-all hover:-translate-y-0.5 hover:border-ember-500/40 hover:bg-obsidian-850"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-ember-400">
                {m.teamSize === 1 ? "Solo / 1v1" : `${m.teamSize}-Player Team`}
              </p>
              <h3 className="mt-2 font-display text-base font-bold text-white group-hover:text-ember-300">
                {m.name}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                {m.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Announcements & Top Players */}
      <section className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* Announcements */}
        <div className="rounded-2xl border border-white/[0.07] bg-obsidian-900 p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2.5 font-display text-xl font-bold text-white">
              <Megaphone className="h-5 w-5 text-ember-400" />
              Latest Announcements
            </h2>
            <Link
              href="/announcements"
              className="text-xs font-semibold text-ember-400 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {announcements.slice(0, 4).map((a) => (
              <div
                key={a._id}
                className="rounded-xl border border-white/[0.06] bg-obsidian-950/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">{a.title}</h3>
                  <span className="shrink-0 text-[11px] text-slate-500">
                    {formatDhakaDate(a.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {a.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Leaderboard Preview */}
        <div className="rounded-2xl border border-white/[0.07] bg-obsidian-900 p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2.5 font-display text-xl font-bold text-white">
              <Medal className="h-5 w-5 text-amber-400" />
              Top Bangladesh Players
            </h2>
            <Link
              href="/leaderboard"
              className="text-xs font-semibold text-ember-400 hover:underline"
            >
              Full standings
            </Link>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] text-slate-400">
                  <th className="py-2.5">#</th>
                  <th className="py-2.5">Player (UID)</th>
                  <th className="py-2.5 text-right">Kills</th>
                  <th className="py-2.5 text-right">Points</th>
                  <th className="py-2.5 text-right">Won</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {topPlayers.slice(0, 6).map((p, idx) => (
                  <tr key={p._id} className="text-slate-200 hover:bg-white/[0.02]">
                    <td className="tabular-nums py-3 font-mono font-bold text-amber-400">
                      {idx + 1}
                    </td>
                    <td className="py-3">
                      <span className="font-semibold text-white">
                        {p.inGameName}
                      </span>
                      <span className="ml-2 font-mono text-[11px] text-slate-500">
                        {p.freeFireUid}
                      </span>
                    </td>
                    <td className="tabular-nums py-3 text-right font-mono">
                      {p.stats?.totalKills || 0}
                    </td>
                    <td className="tabular-nums py-3 text-right font-mono font-bold text-tactical-400">
                      {p.stats?.totalPoints || 0}
                    </td>
                    <td className="tabular-nums py-3 text-right font-mono font-semibold text-emerald-400">
                      {formatBDT(p.stats?.totalPrizeWon || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
    </>
  );
}

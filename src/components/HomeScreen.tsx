"use client";

import { t } from "@/lib/i18n";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bomb, Crosshair, Gift, Headset, Megaphone, Swords, Trophy, Users, Wallet } from "lucide-react";
import { apiFetch, formatBDT, formatDhakaDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { TournamentCardItem } from "@/components/TournamentCard";
import { BookedRoom, useMyBookings } from "@/components/MatchCard";

const BANNERS = [
  {
    href: "/tournaments",
    title: "How do I join a tournament match?",
    text: "1. Pick a match  2. Book a slot  3. Get the Room ID",
    icon: Trophy,
    color: "from-emerald-600 to-emerald-950",
  },
  {
    href: "/wallet/add",
    title: "Add money to your wallet",
    text: "Add money with bKash or Nagad",
    icon: Wallet,
    color: "from-ember-500 to-rose-900",
  },
  {
    href: "/support",
    title: "Having a problem?",
    text: "Message Support and an admin will reply",
    icon: Headset,
    color: "from-indigo-600 to-slate-900",
  },
];

const DEFAULT_NOTICE = "Read all the rules before joining a match.";

const MODE_STYLE: Record<string, { color: string; icon: typeof Trophy }> = {
  br_solo: { color: "from-sky-500 to-blue-900", icon: Crosshair },
  br_duo: { color: "from-teal-500 to-teal-950", icon: Users },
  br_squad: { color: "from-amber-500 to-orange-900", icon: Bomb },
  clash_squad: { color: "from-fuchsia-600 to-purple-950", icon: Swords },
  lone_wolf: { color: "from-rose-600 to-red-950", icon: Crosshair },
};

const FINISHED = ["completed", "cancelled", "results_published", "archived"];

function Banners() {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      const el = track.current;
      if (!el?.clientWidth) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % BANNERS.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    }, 4000);
    return () => clearInterval(id);
  }, []);

  return (
    <div>
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl [scrollbar-width:none] md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:rounded-none"
      >
        {BANNERS.map(({ href, title, text, icon: Icon, color }) => (
          <Link
            key={href}
            href={href}
            className={`relative flex aspect-[2/1] w-full shrink-0 snap-center flex-col justify-center overflow-hidden bg-gradient-to-br ${color} p-5 md:aspect-auto md:min-h-44 md:rounded-2xl`}
          >
            <Icon className="absolute -bottom-4 -right-4 h-32 w-32 text-white/15" />
            <h2 className="relative text-2xl font-extrabold leading-snug text-white md:text-xl">{t(title)}</h2>
            <p className="relative mt-2 text-sm font-medium text-white/85">{t(text)}</p>
          </Link>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-2 md:hidden" aria-hidden>
        {BANNERS.map((b, i) => (
          <span key={b.href} className={`h-2 rounded-full ${i === index ? "w-5 bg-ember-500" : "w-2 bg-obsidian-700"}`} />
        ))}
      </div>
    </div>
  );
}

function UpcomingMatch({ item }: { item: TournamentCardItem }) {
  const bookings = useMyBookings(item.slug);
  return (
    <div className="space-y-3 rounded-2xl border border-obsidian-700 bg-obsidian-900 p-3">
      <Link href={`/tournaments/${item.slug}`} className="flex items-center gap-3 active:scale-[0.98]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-white">{item.title}</p>
          <p className="mt-1 text-xs text-slate-400">{formatDhakaDate(item.startsAt)}</p>
          <p className="mt-1 text-xs text-slate-400">
            {item.map}
            {item.slotSummary && ` • ${item.slotSummary.availableSlots} ${t("slots left")}`}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-bold text-emerald-400">{item.entryFee === 0 ? t("FREE") : formatBDT(item.entryFee)}</p>
          <span
            className={`mt-2 inline-block rounded-lg px-4 py-2 text-xs font-bold text-white ${bookings.length ? "bg-emerald-600" : "bg-ember-500"}`}
          >
            {bookings.length ? t("Booked") : t("Join")}
          </span>
        </div>
      </Link>
      <BookedRoom bookings={bookings} />
    </div>
  );
}

/** The home page, on phones and computers. */
export function HomeScreen() {
  const { user, profile } = useAuth();
  const { data: modes = [], isLoading } = useQuery({
    queryKey: ["game-modes"],
    queryFn: () => apiFetch<{ _id: string; code: string; name: string }[]>("/game-modes"),
  });
  const { data: tournaments = [] } = useQuery({
    queryKey: ["home-mode-counts"],
    queryFn: () =>
      apiFetch<TournamentCardItem[]>("/tournaments?limit=100"),
    refetchInterval: 60_000,
  });
  const { data: announcements = [] } = useQuery({
    queryKey: ["home-announcements"],
    queryFn: () => apiFetch<{ _id: string; title: string }[]>("/announcements?scope=global"),
  });

  const open = tournaments.filter((t) => !FINISHED.includes(t.status));
  // Soonest first, so the next match to join is at the top
  const upcoming = open
    .filter((t) => Date.parse(t.startsAt) > Date.now())
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)).slice(0, 8);
  const notice = announcements.slice(0, 3).map((a) => a.title).join("   •   ") || t(DEFAULT_NOTICE);
  const cards = [
    ...modes.map((m) => ({
      key: m.code,
      name: m.name,
      href: `/tournaments?mode=${m.code}`,
      count: open.filter((t) => t.gameModeCode === m.code).length,
      ...(MODE_STYLE[m.code] ?? { color: "from-slate-500 to-slate-900", icon: Trophy }),
    })),
    {
      key: "free",
      name: "Free Matches",
      href: "/tournaments?isFree=true",
      count: open.filter((t) => t.entryFee === 0).length,
      color: "from-emerald-500 to-green-950",
      icon: Gift,
    },
  ];

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-4 md:max-w-6xl md:space-y-6 md:px-6 md:py-8">
      <p className="truncate text-lg font-bold text-white">
        {t("Welcome")}{user ? `, ${profile?.fullName || user.username}` : ` ${t("to E SPORTS Hub")}`}
      </p>
      <Banners />
      <div className="flex items-center gap-3 overflow-hidden rounded-xl border border-ember-500/30 bg-ember-500/10 px-3 py-2.5">
        <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-ember-400">
          <Megaphone className="h-4 w-4" /> {t("Notice:")}
        </span>
        <div className="min-w-0 flex-1 overflow-hidden whitespace-nowrap">
          <p className="marquee inline-block text-sm font-semibold text-slate-100">{notice}</p>
        </div>
      </div>

      {upcoming.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">{t("Upcoming Matches")}</h2>
            <Link href="/tournaments" className="py-2 pl-3 text-sm font-semibold text-ember-400">
              {t("See all")}
            </Link>
          </div>
          <div className="space-y-2 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0 lg:grid-cols-3">
            {upcoming.map((t) => (
              <UpcomingMatch key={t._id} item={t} />
            ))}
          </div>
        </section>
      )}

      <h2 className="pt-1 text-center font-display text-xl font-bold tracking-wide text-white">FREE FIRE</h2>
      {isLoading && <div className="h-40 animate-pulse rounded-2xl bg-obsidian-900" />}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {cards.map(({ key, name, href, count, color, icon: Icon }) => (
          <Link
            key={key}
            href={href}
            className="overflow-hidden rounded-2xl border border-obsidian-700 bg-obsidian-900 active:scale-[0.98]"
          >
            <div className={`flex aspect-[4/3] items-center justify-center bg-gradient-to-br md:aspect-[2/1] ${color}`}>
              <Icon className="h-16 w-16 text-white/90" strokeWidth={1.5} />
            </div>
            <div className="p-3">
              <p className="text-sm font-bold uppercase leading-snug text-white">{key === "free" ? t("Free Matches") : name}</p>
              <p className="mt-1 text-xs text-slate-400">
                {count ? `${count} ${t("matches found")}` : t("No matches yet")}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

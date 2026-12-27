"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bomb, Crosshair, Gift, Headset, Megaphone, Swords, Trophy, Users, Wallet } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const BANNERS = [
  {
    href: "/tournaments",
    title: "কিভাবে টুর্নামেন্ট ম্যাচ এ জয়েন করবেন?",
    text: "১. ম্যাচ বেছে নিন  ২. স্লট বুক করুন  ৩. রুম আইডি নিন",
    icon: Trophy,
    color: "from-emerald-600 to-emerald-950",
  },
  {
    href: "/wallet/add",
    title: "ওয়ালেটে টাকা যোগ করুন",
    text: "বিকাশ বা নগদ দিয়ে অ্যাড মানি করুন",
    icon: Wallet,
    color: "from-ember-500 to-rose-900",
  },
  {
    href: "/support",
    title: "কোনো সমস্যা হচ্ছে?",
    text: "সাপোর্টে মেসেজ দিন, এডমিন রিপ্লাই দেবে",
    icon: Headset,
    color: "from-indigo-600 to-slate-900",
  },
];

const DEFAULT_NOTICE = "সকল রুলস পড়ে তারপর ম্যাচ এ জয়েন করুন।";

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
        className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl [scrollbar-width:none]"
      >
        {BANNERS.map(({ href, title, text, icon: Icon, color }) => (
          <Link
            key={href}
            href={href}
            className={`relative flex aspect-[2/1] w-full shrink-0 snap-center flex-col justify-center overflow-hidden bg-gradient-to-br ${color} p-5`}
          >
            <Icon className="absolute -bottom-4 -right-4 h-32 w-32 text-white/15" />
            <h2 className="relative text-2xl font-extrabold leading-snug text-white">{title}</h2>
            <p className="relative mt-2 text-sm font-medium text-white/85">{text}</p>
          </Link>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-2" aria-hidden>
        {BANNERS.map((b, i) => (
          <span key={b.href} className={`h-2 rounded-full ${i === index ? "w-5 bg-ember-500" : "w-2 bg-obsidian-700"}`} />
        ))}
      </div>
    </div>
  );
}

export function MobileHome() {
  const { user, profile } = useAuth();
  const { data: modes = [], isLoading } = useQuery({
    queryKey: ["game-modes"],
    queryFn: () => apiFetch<{ _id: string; code: string; name: string }[]>("/game-modes"),
  });
  const { data: tournaments = [] } = useQuery({
    queryKey: ["home-mode-counts"],
    queryFn: () =>
      apiFetch<{ gameModeCode: string; status: string; entryFee: number }[]>("/tournaments?limit=100"),
  });
  const { data: announcements = [] } = useQuery({
    queryKey: ["home-announcements"],
    queryFn: () => apiFetch<{ _id: string; title: string }[]>("/announcements"),
  });

  const open = tournaments.filter((t) => !FINISHED.includes(t.status));
  const notice = announcements.slice(0, 3).map((a) => a.title).join("   •   ") || DEFAULT_NOTICE;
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
    <div className="mx-auto max-w-xl space-y-4 px-4 py-4">
      <p className="truncate text-lg font-bold text-white">
        Welcome{user ? `, ${profile?.fullName || user.username}` : " to E SPORTS Hub"}
      </p>
      <Banners />
      <div className="flex items-center gap-3 overflow-hidden rounded-xl border border-ember-500/30 bg-ember-500/10 px-3 py-2.5">
        <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-ember-400">
          <Megaphone className="h-4 w-4" /> নোটিশঃ
        </span>
        <div className="min-w-0 flex-1 overflow-hidden whitespace-nowrap">
          <p className="marquee inline-block text-sm font-semibold text-slate-100">{notice}</p>
        </div>
      </div>

      <h2 className="pt-1 text-center font-display text-xl font-bold tracking-wide text-white">FREE FIRE</h2>
      {isLoading && <div className="h-40 animate-pulse rounded-2xl bg-obsidian-900" />}
      <div className="grid grid-cols-2 gap-3">
        {cards.map(({ key, name, href, count, color, icon: Icon }) => (
          <Link
            key={key}
            href={href}
            className="overflow-hidden rounded-2xl border border-obsidian-700 bg-obsidian-900 active:scale-[0.98]"
          >
            <div className={`flex aspect-[4/3] items-center justify-center bg-gradient-to-br ${color}`}>
              <Icon className="h-16 w-16 text-white/90" strokeWidth={1.5} />
            </div>
            <div className="p-3">
              <p className="text-sm font-bold uppercase leading-snug text-white">{name}</p>
              <p className="mt-1 text-xs text-slate-400">
                {count ? `${count} match${count > 1 ? "es" : ""} found` : "No matches yet"}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

"use client";

import { t } from "@/lib/i18n";
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Medal } from "lucide-react";
import { apiFetch, formatBDT } from "@/lib/api";

interface PlayerStanding {
  _id: string;
  inGameName: string;
  freeFireUid: string;
  region: string;
  stats: {
    matchesPlayed: number;
    wins: number;
    totalKills: number;
    totalPoints: number;
    totalPrizeWon: number;
  };
}

export default function LeaderboardPage() {
  const { data: players = [], isLoading } = useQuery({
    queryKey: ["global-leaderboard"],
    queryFn: () => apiFetch<PlayerStanding[]>("/leaderboards/players"),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <Medal className="h-7 w-7 text-amber-400" />
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            {t("Bangladesh Player Leaderboard")}
          </h1>
          <p className="text-sm text-slate-400">
            {t("Official rankings calculated from published tournament results.")}
          </p>
        </div>
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-obsidian-800 bg-obsidian-900">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-obsidian-800 text-xs uppercase text-slate-400">
              <th className="px-5 py-3.5">{t("Rank")}</th>
              <th className="px-5 py-3.5">{t("In-Game Name")}</th>
              <th className="px-5 py-3.5">{t("Free Fire UID")}</th>
              <th className="px-5 py-3.5 text-right">{t("Matches")}</th>
              <th className="px-5 py-3.5 text-right">{t("Booyahs")}</th>
              <th className="px-5 py-3.5 text-right">{t("Kills")}</th>
              <th className="px-5 py-3.5 text-right">{t("Points")}</th>
              <th className="px-5 py-3.5 text-right">{t("Prize Won")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-obsidian-800/60">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-slate-400">
                  {t("Loading standings...")}
                </td>
              </tr>
            ) : (
              players.map((p, idx) => (
                <tr key={p._id} className="hover:bg-obsidian-850/60">
                  <td className="px-5 py-3.5 font-mono font-bold text-amber-400">
                    #{idx + 1}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-white">
                    {p.inGameName}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-400">
                    {p.freeFireUid}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono">
                    {p.stats?.matchesPlayed || 0}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono">
                    {p.stats?.wins || 0}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono">
                    {p.stats?.totalKills || 0}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-bold text-tactical-400">
                    {p.stats?.totalPoints || 0}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-emerald-400">
                    {formatBDT(p.stats?.totalPrizeWon || 0)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

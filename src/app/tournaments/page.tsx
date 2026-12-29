"use client";

import { t } from "@/lib/i18n";
import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { TournamentCard, type TournamentCardItem } from "@/components/TournamentCard";

interface GameModeItem {
  _id: string;
  code: string;
  name: string;
}

export default function TournamentsPage() {
  return (
    <Suspense fallback={null}>
      <TournamentList />
    </Suspense>
  );
}

function TournamentList() {
  const params = useSearchParams();
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("");
  const [type, setType] = useState("");
  const [isFree, setIsFree] = useState("");
  const [status, setStatus] = useState("");

  // Apply filters from links such as /tournaments?isFree=true or ?mode=br_solo
  useEffect(() => {
    setMode(params.get("mode") ?? "");
    setIsFree(params.get("isFree") ?? "");
  }, [params]);

  const { data: modes = [] } = useQuery({
    queryKey: ["game-modes"],
    queryFn: () => apiFetch<GameModeItem[]>("/game-modes"),
  });

  const queryParams = new URLSearchParams();
  if (search) queryParams.set("search", search);
  if (mode) queryParams.set("mode", mode);
  if (type) queryParams.set("type", type);
  if (isFree) queryParams.set("isFree", isFree);
  if (status) queryParams.set("status", status);

  const { data: tournaments = [], isLoading } = useQuery({
    queryKey: ["tournaments", search, mode, type, isFree, status],
    queryFn: () =>
      apiFetch<TournamentCardItem[]>(`/tournaments?${queryParams.toString()}`),
    refetchInterval: 60_000,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          {t("Explore Tournaments")}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {t("Filter by Free Fire game mode, entry fee, or championship format.")}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 grid gap-3 rounded-xl border border-obsidian-800 bg-obsidian-900 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder={t("Search tournament...")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-ember-500 focus:outline-none"
          />
        </div>

        <select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-white focus:border-ember-500 focus:outline-none"
        >
          <option value="">{t("All Game Modes")}</option>
          {modes.map((m) => (
            <option key={m._id} value={m.code}>
              {m.name}
            </option>
          ))}
        </select>

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-white focus:border-ember-500 focus:outline-none"
        >
          <option value="">{t("All Event Types")}</option>
          <option value="free">{t("Free Match")}</option>
          <option value="paid">{t("Paid Match")}</option>
          <option value="daily">{t("Daily Tournament")}</option>
          <option value="championship">{t("Championship")}</option>
          <option value="sponsored">{t("Sponsored Event")}</option>
        </select>

        <select
          value={isFree}
          onChange={(e) => setIsFree(e.target.value)}
          className="rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-white focus:border-ember-500 focus:outline-none"
        >
          <option value="">{t("Free & Paid")}</option>
          <option value="true">{t("Free Entry Only")}</option>
          <option value="false">{t("Paid Entry Only")}</option>
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-white focus:border-ember-500 focus:outline-none"
        >
          <option value="">{t("All Active Statuses")}</option>
          <option value="registration_open">{t("Registration Open")}</option>
          <option value="in_progress">{t("Live / In Progress")}</option>
          <option value="completed">{t("Completed")}</option>
        </select>
      </div>

      {isLoading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-xl border border-obsidian-800 bg-obsidian-900"
            />
          ))}
        </div>
      ) : tournaments.length === 0 ? (
        <div className="mt-10 rounded-xl border border-obsidian-800 bg-obsidian-900 p-12 text-center">
          <Filter className="mx-auto h-8 w-8 text-slate-600" />
          <p className="mt-3 text-sm font-medium text-slate-300">
            {t("No tournaments match your filters.")}
          </p>
          <button
            onClick={() => {
              setSearch("");
              setMode("");
              setType("");
              setIsFree("");
              setStatus("");
            }}
            className="mt-3 text-xs font-semibold text-ember-400 hover:underline"
          >
            {t("Reset all filters")}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((t) => (
            <TournamentCard key={t._id} tournament={t} />
          ))}
        </div>
      )}
    </div>
  );
}

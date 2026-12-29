"use client";

import { t } from "@/lib/i18n";
import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { cardClass, PageTitle, primaryButton, SignInGate } from "@/components/ui";
import { MatchCard, isFinished, type Booking } from "@/components/MatchCard";

export default function MatchesPage() {
  return (
    <SignInGate>
      <Matches />
    </SignInGate>
  );
}

function Matches() {
  const [view, setView] = useState<"upcoming" | "history">("upcoming");
  const { data, isLoading, error } = useQuery({
    queryKey: ["player-dashboard"],
    queryFn: () => apiFetch<{ registrations: Booking[] }>("/users/dashboard"),
    refetchInterval: 30_000,
  });
  const list = (data?.registrations ?? []).filter((b) => isFinished(b) === (view === "history"));
  if (view === "upcoming") {
    // Soonest match first
    list.sort((a, b) => (a.matchId?.scheduledAt ?? "").localeCompare(b.matchId?.scheduledAt ?? ""));
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-5">
      <PageTitle title={t("My Matches")} />
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-obsidian-900 p-1">
        {(["upcoming", "history"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`min-h-11 rounded-lg text-sm font-bold capitalize ${
              view === v ? "bg-ember-500 text-white" : "text-slate-400"
            }`}
          >
            {t(v)}
          </button>
        ))}
      </div>
      {isLoading && <div className="h-48 animate-pulse rounded-2xl bg-obsidian-900" />}
      {error && <p className="text-sm text-rose-300">{error.message}</p>}
      {data && list.length === 0 && (
        <div className={`${cardClass} space-y-4 text-center`}>
          <p className="text-slate-300">
            {view === "upcoming" ? t("You have no booked match.") : t("No finished matches yet.")}
          </p>
          {view === "upcoming" && (
            <Link href="/tournaments" className={primaryButton}>
              {t("Find a tournament")}
            </Link>
          )}
        </div>
      )}
      {list.map((b) => (
        <MatchCard key={b._id} booking={b} />
      ))}
    </div>
  );
}

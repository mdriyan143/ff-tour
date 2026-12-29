"use client";

import { t } from "@/lib/i18n";
import React from "react";
import Link from "next/link";
import { Calendar, Users, Trophy, MapPin, ArrowRight } from "lucide-react";
import { formatBDT, formatDhakaDate } from "@/lib/api";
import type { SlotSummary } from "./SlotGrid";
import { BookedRoom, useMyBookings } from "./MatchCard";

export interface TournamentCardItem {
  _id: string;
  title: string;
  slug: string;
  shortDescription: string;
  tournamentType: string;
  structureType: string;
  gameModeCode: string;
  gameModeId?: { name: string };
  teamSize: number;
  map: string;
  entryFee: number;
  entryFeeUnit: string;
  totalPrizePool: number;
  isGuaranteedPrize: boolean;
  startsAt: string;
  status: string;
  slotSummary?: SlotSummary | null;
}

const STATUS_BADGE: Record<string, string> = {
  registration_open: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  in_progress: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  full: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  completed: "bg-slate-700/50 text-slate-300 border-slate-600",
  published: "bg-tactical-500/15 text-tactical-300 border-tactical-500/30",
};

export function TournamentCard({ tournament }: { tournament: TournamentCardItem }) {
  const summary = tournament.slotSummary;
  const bookings = useMyBookings(tournament.slug);
  const fillPercent =
    summary && summary.totalSlots > 0
      ? Math.min(
          100,
          Math.round(
            ((summary.bookedSlots + summary.reservedSlots) / summary.totalSlots) * 100
          )
        )
      : 0;

  const bannerSrc =
    tournament.tournamentType === "championship"
      ? "/images/banner-championship.svg"
      : tournament.map?.toLowerCase() === "kalahari"
      ? "/images/banner-kalahari.svg"
      : "/images/banner-bermuda.svg";

  return (
    <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-obsidian-900 shadow-lg shadow-black/25 transition-all duration-200 hover:-translate-y-1 hover:border-ember-500/45 hover:bg-obsidian-850">
      <div>
        {/* Tournament Artwork Banner */}
        <div className="on-color relative h-28 w-full overflow-hidden border-b border-white/[0.06] bg-obsidian-950">
          <img
            src={bannerSrc}
            alt={tournament.title}
            className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
          />
          <div className="card-fade absolute inset-0 bg-gradient-to-t from-obsidian-900 via-transparent to-transparent" />
          <div className="absolute right-3 top-3 flex items-center gap-1.5">
            {tournament.status === "registration_open" && (
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            )}
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
                STATUS_BADGE[tournament.status] || "border-obsidian-700 bg-obsidian-800/80 text-slate-300"
              }`}
            >
              {t(tournament.status.replace(/_/g, " "))}
            </span>
          </div>
        </div>

        <div className="p-5 pb-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border border-ember-500/20 bg-ember-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ember-400">
              {tournament.gameModeId?.name || tournament.gameModeCode}
            </span>
            {tournament.structureType === "multi_round" && (
              <span className="rounded-md border border-tactical-500/20 bg-tactical-500/10 px-2 py-1 text-[11px] font-semibold text-tactical-300">
                {t("Multi-Round")}
              </span>
            )}
          </div>

        <Link href={`/tournaments/${tournament.slug}`}>
          <h3 className="mt-3.5 font-display text-lg font-bold leading-snug text-white transition-colors group-hover:text-ember-400">
            {tournament.title}
          </h3>
        </Link>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
            {tournament.shortDescription}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/[0.06] bg-obsidian-950/80 p-3.5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {t("Prize Pool")}
            </p>
            <p className="tabular-nums mt-1 flex items-center gap-1.5 font-mono text-sm font-bold text-amber-400">
              <Trophy className="h-3.5 w-3.5 shrink-0" />
              {formatBDT(tournament.totalPrizePool)}
            </p>
          </div>
          <div className="border-l border-white/[0.06] pl-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {t("Entry Fee")}
            </p>
            <p className="tabular-nums mt-1 font-mono text-sm font-bold text-white">
              {tournament.entryFee === 0 ? (
                <span className="text-emerald-400">{t("FREE")}</span>
              ) : (
                `${formatBDT(tournament.entryFee)} / ${t(tournament.entryFeeUnit)}`
              )}
            </p>
          </div>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-3.5 p-5 pt-0">
        {summary && (
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="tabular-nums flex items-center gap-1.5 font-medium text-slate-300">
                <Users className="h-3.5 w-3.5 text-slate-400" />
                {summary.bookedSlots} / {summary.totalSlots}{" "}{t("Booked")}
              </span>
              <span className="tabular-nums font-mono font-bold text-emerald-400">
                {summary.availableSlots}{" "}{t("open")}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-obsidian-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-ember-500 to-amber-400 transition-all duration-300"
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            {formatDhakaDate(tournament.startsAt)}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-500" />
            {tournament.map}
          </span>
        </div>

        <BookedRoom bookings={bookings} />

        <Link
          href={`/tournaments/${tournament.slug}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-obsidian-800 py-2.5 text-xs font-bold text-white transition-all group-hover:bg-ember-500"
        >
          {bookings.length ? t("Booked • View match") : <>{t("View Slots & Register")}</>}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}

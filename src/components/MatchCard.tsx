"use client";

import { t } from "@/lib/i18n";
import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { KeyRound, Trophy } from "lucide-react";
import { apiFetch, formatBDT, formatDhakaDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { cardClass, Countdown, CopyButton, useNow } from "@/components/ui";

export interface Booking {
  _id: string;
  registrationCode: string;
  status: string;
  slotNumber?: number;
  lobbyId?: { name: string };
  tournamentId?: {
    title: string;
    slug: string;
    entryFee: number;
    entryFeeUnit: "player" | "team";
    totalPrizePool: number;
    teamSize: number;
  };
  matchId?: {
    _id: string;
    title: string;
    scheduledAt: string;
    status: string;
    credentialReleaseTime: string;
    map: string;
  };
}

export const isFinished = (b: Booking) =>
  ["cancelled", "expired", "refunded", "rejected"].includes(b.status) ||
  ["results_published", "completed", "cancelled"].includes(b.matchId?.status ?? "");

function Room({ matchId, releaseAt }: { matchId: string; releaseAt: string }) {
  const now = useNow();
  const released = now > 0 && new Date(releaseAt).getTime() <= now;
  const { data, error } = useQuery({
    queryKey: ["room", matchId],
    queryFn: () => apiFetch<{ roomId: string; roomPassword: string }>(`/room-details/${matchId}`),
    enabled: released,
    retry: false,
    // Keep asking until the admin publishes it
    refetchInterval: (q) => (q.state.data ? 60_000 : 15_000),
  });

  if (!released) {
    return <Countdown target={releaseAt} label={t("Room ID & password in")} done={t("Loading room details…")} />;
  }
  if (!data) {
    return (
      <p className="rounded-xl bg-obsidian-950 px-4 py-3 text-sm text-amber-300">
        {error ? error.message : t("Loading room details…")}
      </p>
    );
  }
  return (
    <div className="space-y-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
      <p className="flex items-center gap-2 text-sm font-bold text-emerald-300">
        <KeyRound className="h-4 w-4" />{" "}{t("Room details")}
      </p>
      {[
        [t("Room ID"), data.roomId],
        [t("Password"), data.roomPassword],
      ].map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">{label}</p>
            <p className="break-all font-mono text-lg font-bold text-white">{value}</p>
          </div>
          <CopyButton value={value} label={label} />
        </div>
      ))}
    </div>
  );
}

/** The signed-in player's running bookings in one tournament. */
export function useMyBookings(slug: string) {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["player-dashboard"],
    queryFn: () => apiFetch<{ registrations: Booking[] }>("/users/dashboard"),
    enabled: Boolean(user),
    refetchInterval: 30_000,
  });
  if (!user) return [];
  return (data?.registrations ?? []).filter(
    (b) => b.tournamentId?.slug === slug && ["confirmed", "checked_in"].includes(b.status) && !isFinished(b)
  );
}

/** Slot number, room ID and password, shown where the player booked. */
export function BookedRoom({ bookings }: { bookings: Booking[] }) {
  return (
    <>
      {bookings.map(
        (b) =>
          b.matchId && (
            <div key={b._id} className="space-y-1">
              <p className="text-xs font-semibold text-emerald-300">
                {t("Booked for you")}{b.slotNumber ? ` • ${t("Slot")} #${b.slotNumber}` : ""}
                {bookings.length > 1 ? ` • ${b.matchId.title}` : ""}
              </p>
              <Room matchId={b.matchId._id} releaseAt={b.matchId.credentialReleaseTime} />
            </div>
          )
      )}
    </>
  );
}

export function MatchCard({ booking }: { booking: Booking }) {
  const { matchId: match, tournamentId: tour } = booking;
  const finished = isFinished(booking);
  const joined = ["confirmed", "checked_in"].includes(booking.status);
  const fee = tour ? (tour.entryFeeUnit === "team" ? tour.entryFee : tour.entryFee * tour.teamSize) : 0;

  return (
    <article className={`${cardClass} space-y-3`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-lg font-bold leading-snug text-white">{tour?.title || match?.title}</h2>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold capitalize ${
            joined ? "bg-emerald-500/20 text-emerald-300" : "bg-obsidian-700 text-slate-200"
          }`}
        >
          {t(booking.status.replace(/_/g, " "))}
        </span>
      </div>
      {match && (
        <p className="text-sm text-slate-400">
          {match.title} · {match.map} · {formatDhakaDate(match.scheduledAt)}
        </p>
      )}
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-obsidian-950 py-2">
          <dt className="text-[11px] text-slate-400">{t("Slot")}</dt>
          <dd className="font-mono font-bold text-white">{booking.slotNumber ? `#${booking.slotNumber}` : "—"}</dd>
          <dd className="truncate px-1 text-[10px] text-slate-500">{booking.lobbyId?.name}</dd>
        </div>
        <div className="rounded-xl bg-obsidian-950 py-2">
          <dt className="text-[11px] text-slate-400">{t("Entry")}</dt>
          <dd className="font-mono font-bold text-white">{fee ? formatBDT(fee) : t("Free")}</dd>
        </div>
        <div className="rounded-xl bg-obsidian-950 py-2">
          <dt className="text-[11px] text-slate-400">{t("Prize pool")}</dt>
          <dd className="flex items-center justify-center gap-1 font-mono font-bold text-amber-400">
            <Trophy className="h-3.5 w-3.5" />
            {formatBDT(tour?.totalPrizePool ?? 0)}
          </dd>
        </div>
      </dl>

      {!finished && match && (
        <>
          <Countdown target={match.scheduledAt} label={t("Match starts in")} done={t("Match time has started")} />
          {joined && <Room matchId={match._id} releaseAt={match.credentialReleaseTime} />}
        </>
      )}

      {tour && (
        <Link
          href={`/tournaments/${tour.slug}`}
          className="flex min-h-11 items-center justify-center rounded-xl border border-obsidian-700 text-sm font-semibold text-slate-200"
        >
          {t("Match details")}
        </Link>
      )}
      <p className="text-center font-mono text-[11px] text-slate-500">{booking.registrationCode}</p>
    </article>
  );
}

"use client";

import { t } from "@/lib/i18n";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import {
  Trophy,
  Calendar,
  MapPin,
  Shield,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { apiFetch, ApiError, formatBDT, formatDhakaDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { Countdown } from "@/components/ui";
import { BookedRoom, useMyBookings } from "@/components/MatchCard";
import { SlotGrid, type SlotItem, type SlotSummary } from "@/components/SlotGrid";

interface TournamentDetailResponse {
  tournament: {
    _id: string;
    title: string;
    slug: string;
    shortDescription: string;
    fullRules: string;
    tournamentType: string;
    structureType: string;
    gameModeCode: string;
    teamSize: number;
    registrationUnit: "player" | "team";
    map: string;
    organizerName: string;
    sponsorName?: string;
    allowManualSlotSelection: boolean;
    waitingListEnabled: boolean;
    entryFee: number;
    entryFeeUnit: "player" | "team";
    totalPrizePool: number;
    isGuaranteedPrize: boolean;
    prizeDistribution: { position: number; label: string; amount: number }[];
    mvpAwardAmount: number;
    refundPolicy: string;
    scoringSnapshot: {
      profileName: string;
      pointsPerKill: number;
      placementPoints: Record<string, number>;
    };
    registrationOpensAt: string;
    registrationClosesAt: string;
    startsAt: string;
    status: string;
  };
  stages: { _id: string; name: string; stageType: string; order: number; capacity: number; advancingCount: number }[];
  matches: {
    _id: string;
    stageId: string;
    title: string;
    map: string;
    scheduledAt: string;
    status: string;
    slotSummary: SlotSummary;
  }[];
  standings: {
    key: string;
    participantName: string;
    matchesPlayed: number;
    booyahs: number;
    totalKills: number;
    totalPoints: number;
    totalPrize: number;
  }[];
}

interface TeamOption {
  _id: string;
  name: string;
  tag: string;
  members: { inGameName: string; freeFireUid: string; role: string }[];
}

export default function TournamentDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, profile } = useAuth();

  const [selectedMatchId, setSelectedMatchId] = useState<string>("");
  const [selectedLobbyId, setSelectedLobbyId] = useState<string>("all");
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [manualParticipants, setManualParticipants] = useState<
    { inGameName: string; freeFireUid: string; role: "captain" | "player" }[]
  >([]);
  const [regLoading, setRegLoading] = useState(false);
  const [regMessage, setRegMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["tournament-detail", slug],
    queryFn: () => apiFetch<TournamentDetailResponse>(`/tournaments/${slug}`),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (data?.matches?.length && !selectedMatchId) {
      setSelectedMatchId(data.matches[0]._id);
    }
  }, [data, selectedMatchId]);

  // A picked slot belongs to one match only
  useEffect(() => {
    setSelectedSlotId(null);
    setSelectedLobbyId("all");
  }, [selectedMatchId]);

  // Initialize manual participant inputs for Duo/Squad
  useEffect(() => {
    if (data?.tournament) {
      const size = data.tournament.teamSize;
      setManualParticipants(
        Array.from({ length: size }, (_, i) => ({
          inGameName: i === 0 && profile ? profile.inGameName : "",
          freeFireUid: i === 0 && profile ? profile.freeFireUid : "",
          role: i === 0 ? "captain" : "player",
        }))
      );
    }
  }, [data?.tournament?._id, data?.tournament?.teamSize, profile]);

  const { data: slotData } = useQuery({
    queryKey: ["match-slots", selectedMatchId],
    queryFn: () =>
      apiFetch<{
        summary: SlotSummary;
        lobbies: { _id: string; name: string; code: string }[];
        slots: SlotItem[];
      }>(`/slots/match/${selectedMatchId}`),
    enabled: Boolean(selectedMatchId),
    // The hosting cannot hold a live connection, so check again every few seconds
    refetchInterval: 15_000,
  });

  const { data: myTeams = [] } = useQuery({
    queryKey: ["my-teams"],
    queryFn: () => apiFetch<TeamOption[]>("/teams/my"),
    enabled: Boolean(user && data?.tournament?.registrationUnit === "team"),
  });

  const { data: mine } = useQuery({
    queryKey: ["player-dashboard"],
    queryFn: () =>
      apiFetch<{ registrations: { status: string; tournamentId?: { slug: string } }[] }>("/users/dashboard"),
    enabled: Boolean(user),
  });

  const myBookings = useMyBookings(slug);

  const { data: notices = [] } = useQuery({
    queryKey: ["match-notices", selectedMatchId],
    queryFn: () =>
      apiFetch<{ _id: string; title: string; body: string }[]>(
        `/announcements?scope=match&matchId=${selectedMatchId}`
      ),
    enabled: Boolean(selectedMatchId),
    refetchInterval: 60_000,
  });

  // Real-time Socket.IO slot updates
  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL;
    // Without a socket server the 15 second refresh keeps slots current
    if (!selectedMatchId || !socketUrl) return;
    const socket = io(socketUrl);
    socket.emit("join_match", selectedMatchId);
    socket.on("match:slots_updated", () => {
      queryClient.invalidateQueries({ queryKey: ["match-slots", selectedMatchId] });
      queryClient.invalidateQueries({ queryKey: ["tournament-detail", slug] });
    });
    return () => {
      socket.emit("leave_match", selectedMatchId);
      socket.disconnect();
    };
  }, [selectedMatchId, queryClient, slug]);

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-slate-400">
        {error instanceof ApiError ? error.message : t("Could not load this tournament.")}
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-obsidian-900" />
      </div>
    );
  }

  const { tournament, matches, standings } = data;
  const activeMatch = matches.find((m) => m._id === selectedMatchId) || matches[0];
  const filteredSlots =
    slotData?.slots.filter((s) =>
      selectedLobbyId === "all" ? true : s.lobbyId === selectedLobbyId
    ) || [];

  const totalFee =
    tournament.entryFee === 0
      ? 0
      : tournament.entryFeeUnit === "team"
      ? tournament.entryFee
      : tournament.entryFee * tournament.teamSize;

  // Only an open first round takes new players; the server refuses the rest
  const firstStage = [...data.stages].sort((a, b) => a.order - b.order)[0];
  const isLaterRound = Boolean(firstStage && activeMatch && activeMatch.stageId !== firstStage._id);
  const canRegister =
    Boolean(activeMatch) &&
    !isLaterRound &&
    ["published", "registration_open"].includes(tournament.status) &&
    ["scheduled", "registration_open"].includes(activeMatch?.status ?? "");

  const booked = mine?.registrations.some(
    (r) =>
      r.tournamentId?.slug === slug && ["confirmed", "checked_in"].includes(r.status)
  );

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push(`/login?redirect=/tournaments/${slug}`);
      return;
    }

    setRegLoading(true);
    setRegMessage(null);
    try {
      const payload: Record<string, unknown> = {
        matchId: activeMatch._id,
        paymentMethod: "wallet",
      };
      if (tournament.allowManualSlotSelection && selectedSlotId) {
        payload.preferredSlotId = selectedSlotId;
      }
      if (tournament.registrationUnit === "team") {
        if (selectedTeamId) {
          payload.teamId = selectedTeamId;
        } else {
          payload.participants = manualParticipants;
        }
      }

      const res = await apiFetch<{
        registration: { registrationCode: string; status: string; slotNumber?: number };
      }>("/registrations", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setRegMessage({
        type: "success",
        text:
          res.registration.status === "waitlisted"
            ? `Added to waitlist (${res.registration.registrationCode}).`
            : res.registration.status === "pending_approval"
            ? `Submitted for approval. Code: ${res.registration.registrationCode}`
            : `Confirmed! Code: ${res.registration.registrationCode} — Assigned Slot #${res.registration.slotNumber}`,
      });
      for (const key of ["wallet", "player-dashboard"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ["match-slots", selectedMatchId] });
      queryClient.invalidateQueries({ queryKey: ["tournament-detail", slug] });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Registration failed";
      setRegMessage({ type: "error", text: msg });
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:space-y-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="rounded-2xl border border-obsidian-700 bg-gradient-to-br from-obsidian-900 via-obsidian-900 to-obsidian-850 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-ember-500/15 px-2.5 py-1 text-xs font-bold uppercase text-ember-400">
            {tournament.gameModeCode}
          </span>
          <span className="rounded-md bg-obsidian-800 px-2.5 py-1 text-xs font-semibold uppercase text-slate-300">
            {tournament.tournamentType}
          </span>
          {tournament.isGuaranteedPrize && (
            <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
              {t("Guaranteed Prize Pool")}
            </span>
          )}
        </div>

        <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
          {tournament.title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          {tournament.shortDescription}
        </p>

        <div className="mt-4">
          <Countdown target={tournament.startsAt} label={t("Starts in")} done={t("Already started")} />
        </div>

        <div className="mt-3 space-y-3 empty:hidden">
          <BookedRoom bookings={myBookings} />
        </div>

        {booked && (
          <Link
            href="/matches"
            className="mt-3 flex min-h-12 items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-bold leading-snug text-white"
          >
            {t("You are booked. See My Matches")}
          </Link>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-obsidian-800 bg-obsidian-950/70 p-3 sm:p-4">
            <p className="text-xs text-slate-400">{t("Total Prize Pool")}</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-amber-400">
              <Trophy className="h-5 w-5" />
              {formatBDT(tournament.totalPrizePool)}
            </p>
          </div>
          <div className="rounded-xl border border-obsidian-800 bg-obsidian-950/70 p-3 sm:p-4">
            <p className="text-xs text-slate-400">{t("Entry Fee")}</p>
            <p className="mt-1 font-mono text-xl font-bold text-white">
              {totalFee === 0 ? (
                <span className="text-emerald-400">{t("FREE")}</span>
              ) : (
                formatBDT(totalFee)
              )}
            </p>
          </div>
          <div className="rounded-xl border border-obsidian-800 bg-obsidian-950/70 p-3 sm:p-4">
            <p className="text-xs text-slate-400">{t("Match Start (BST)")}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-white">
              <Calendar className="h-4 w-4 text-ember-400" />
              {formatDhakaDate(tournament.startsAt)}
            </p>
          </div>
          <div className="rounded-xl border border-obsidian-800 bg-obsidian-950/70 p-3 sm:p-4">
            <p className="text-xs text-slate-400">{t("Map & Organizer")}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-white">
              <MapPin className="h-4 w-4 text-tactical-400" />
              {tournament.map} • {tournament.organizerName}
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Left (Matches + Live Slot Grid + Rules) | Right (Registration Form + Prizes) */}
      <div className="grid gap-5 lg:grid-cols-3 lg:gap-8">
        <div className="min-w-0 space-y-5 lg:col-span-2 lg:space-y-8">
          {/* Match Selector for Multi-round */}
          {matches.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {matches.map((m) => (
                <button
                  key={m._id}
                  onClick={() => setSelectedMatchId(m._id)}
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                    selectedMatchId === m._id
                      ? "border-ember-500 bg-ember-500/15 text-ember-300"
                      : "border-obsidian-700 bg-obsidian-900 text-slate-300 hover:bg-obsidian-850"
                  }`}
                >
                  {m.title}
                </button>
              ))}
            </div>
          )}

          {/* Live Slot Management Grid */}
          <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
                  <Users className="h-5 w-5 text-ember-400" />
                  {t("Live Lobby & Slot Grid")}
                </h2>
                <p className="text-xs text-slate-400">
                  {t("Authoritative real-time slot availability for")}{" "}{activeMatch?.title}
                </p>
              </div>
              {slotData?.lobbies && slotData.lobbies.length > 1 && (
                <select
                  value={selectedLobbyId}
                  onChange={(e) => setSelectedLobbyId(e.target.value)}
                  className="rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-1.5 text-xs text-white"
                >
                  <option value="all">{t("All Lobbies")}</option>
                  {slotData.lobbies.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {slotData ? (
              <SlotGrid
                slots={filteredSlots}
                summary={slotData.summary}
                selectable={tournament.allowManualSlotSelection}
                selectedSlotId={selectedSlotId}
                onSelectSlot={(slot) => {
                  if (tournament.allowManualSlotSelection) {
                    setSelectedSlotId(slot._id);
                  }
                }}
              />
            ) : (
              <div className="h-40 animate-pulse rounded-xl bg-obsidian-850" />
            )}
          </div>

          {/* Rules, Scoring & Refund Policy */}
          <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6 space-y-5">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
                <Shield className="h-5 w-5 text-tactical-400" />
                {t("Rules & Scoring System")}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">
                {tournament.fullRules}
              </p>
            </div>

            <div className="grid gap-4 border-t border-obsidian-800 pt-5 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {t("Scoring (")}{tournament.scoringSnapshot.profileName})
                </h3>
                <p className="mt-1.5 text-sm text-white">
                  <span className="font-mono font-bold text-ember-400">
                    {tournament.scoringSnapshot.pointsPerKill}{" "}{t("pt")}
                  </span>{" "}
                  {t("per elimination")}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Object.entries(tournament.scoringSnapshot.placementPoints || {}).map(
                    ([rank, pts]) => (
                      <span
                        key={rank}
                        className="rounded bg-obsidian-950 px-2 py-1 font-mono text-[11px] text-slate-300"
                      >
                        #{rank}: {pts}{t("pt")}
                      </span>
                    )
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {t("Refund & Cancellation Policy")}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {tournament.refundPolicy}
                </p>
              </div>
            </div>
          </div>

          {/* Standings if available */}
          {standings.length > 0 && (
            <div className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6">
              <h2 className="font-display text-xl font-bold text-white">
                {t("Official Standings")}
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-obsidian-800 text-slate-400">
                      <th className="py-2">#</th>
                      <th className="py-2">{t("Participant")}</th>
                      <th className="py-2 text-right">{t("Booyah")}</th>
                      <th className="py-2 text-right">{t("Kills")}</th>
                      <th className="py-2 text-right">{t("Total Pts")}</th>
                      <th className="py-2 text-right">{t("Prize")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-obsidian-800/60">
                    {standings.map((s, idx) => (
                      <tr key={s.key} className="text-slate-200">
                        <td className="py-2.5 font-mono font-bold text-amber-400">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 font-semibold text-white">
                          {s.participantName}
                        </td>
                        <td className="py-2.5 text-right font-mono">{s.booyahs}</td>
                        <td className="py-2.5 text-right font-mono">{s.totalKills}</td>
                        <td className="py-2.5 text-right font-mono font-bold text-tactical-400">
                          {s.totalPoints}
                        </td>
                        <td className="py-2.5 text-right font-mono text-emerald-400">
                          {formatBDT(s.totalPrize)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Registration + Prize Breakdown */}
        <div className="order-first flex min-w-0 flex-col gap-5 lg:order-none">
          {!canRegister && (
            <p className="rounded-2xl border border-obsidian-700 bg-obsidian-900 p-5 text-sm text-slate-300">
              {isLaterRound
                ? t("Players enter this round by qualifying.")
                : t("Registration is closed for this match.")}
            </p>
          )}

          {notices.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-amber-500/40 bg-obsidian-900 p-5">
              {notices.map((n) => (
                <div key={n._id}>
                  <p className="text-sm font-bold text-white">{n.title}</p>
                  <p className="text-sm text-slate-300">{n.body}</p>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleRegister}
            // A single-match tournament cannot be booked twice
            hidden={!canRegister || (booked && matches.length === 1)}
            className="rounded-2xl border border-obsidian-700 bg-obsidian-900 p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-white">
              {t("Register for Match")}
            </h2>

            {tournament.allowManualSlotSelection && (
              <div className="rounded-lg border border-tactical-500/30 bg-tactical-500/10 p-3 text-xs text-tactical-300">
                {selectedSlotId
                  ? t("Manual slot selected! Click Register to claim it.")
                  : t("Tip: Click any green slot in the grid to pick your preferred slot.")}
              </div>
            )}

            {tournament.registrationUnit === "team" && (
              <div className="space-y-3">
                {myTeams.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      {t("Select Existing Team (Optional)")}
                    </label>
                    <select
                      value={selectedTeamId}
                      onChange={(e) => setSelectedTeamId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
                    >
                      <option value="">{t("Enter roster manually")}</option>
                      {myTeams.map((team) => (
                        <option key={team._id} value={team._id}>
                          [{team.tag}] {team.name} ({team.members.length}{" "}{t("members)")}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {!selectedTeamId && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-300">
                      {t("Roster (")}{tournament.teamSize}{" "}{t("Players Required)")}
                    </p>
                    {manualParticipants.map((p, idx) => (
                      <div key={idx} className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          placeholder={`${t("Player")} ${idx + 1} IGN`}
                          value={p.inGameName}
                          onChange={(e) => {
                            const copy = [...manualParticipants];
                            copy[idx].inGameName = e.target.value;
                            setManualParticipants(copy);
                          }}
                          className="min-h-11 min-w-0 rounded-lg border border-obsidian-700 bg-obsidian-950 px-2.5 text-base text-white"
                        />
                        <input
                          type="text"
                          required
                          pattern="[0-9]{6,15}"
                          placeholder={t("FF UID (6-15 digits)")}
                          value={p.freeFireUid}
                          onChange={(e) => {
                            const copy = [...manualParticipants];
                            copy[idx].freeFireUid = e.target.value;
                            setManualParticipants(copy);
                          }}
                          className="min-h-11 min-w-0 rounded-lg border border-obsidian-700 bg-obsidian-950 px-2.5 font-mono text-base text-white"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-lg border border-obsidian-800 bg-obsidian-950 p-3 text-xs space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>{t("Entry Fee")}</span>
                <span className="font-mono font-bold text-white">
                  {totalFee === 0 ? t("FREE") : `${formatBDT(totalFee)} (${t("from Wallet")})`}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>{t("Deadline")}</span>
                <span>{formatDhakaDate(tournament.registrationClosesAt)}</span>
              </div>
            </div>

            {regMessage && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                  regMessage.type === "success"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                }`}
              >
                {regMessage.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{regMessage.text}</span>
              </div>
            )}

            <button
              // Visitors go straight to sign in, without filling the form first
              type={user ? "submit" : "button"}
              onClick={user ? undefined : () => router.push(`/login?redirect=/tournaments/${slug}`)}
              disabled={regLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember-500 py-3 text-sm font-bold text-white shadow-lg shadow-ember-500/20 transition hover:bg-ember-600 disabled:opacity-50"
            >
              {regLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {user
                ? totalFee === 0
                  ? t("Confirm Free Registration")
                  : `${t("Pay")} ${formatBDT(totalFee)} ${t("& Confirm Slot")}`
                : t("Sign In to Register")}
            </button>
          </form>

          {/* Prize Breakdown */}
          <div className="order-first lg:order-none rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6">
            <h3 className="font-display text-lg font-bold text-white">
              {t("Prize Distribution")}
            </h3>
            <div className="mt-4 space-y-2.5">
              {tournament.prizeDistribution.map((p) => (
                <div
                  key={p.position}
                  className="flex items-center justify-between rounded-lg border border-obsidian-800 bg-obsidian-950/70 px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium text-slate-200">
                    #{p.position} {p.label}
                  </span>
                  <span className="font-mono font-bold text-amber-400">
                    {formatBDT(p.amount)}
                  </span>
                </div>
              ))}
              {tournament.mvpAwardAmount > 0 && (
                <div className="flex items-center justify-between rounded-lg border border-tactical-500/30 bg-tactical-500/5 px-3.5 py-2.5 text-sm">
                  <span className="font-medium text-tactical-300">{t("MVP Award")}</span>
                  <span className="font-mono font-bold text-tactical-300">
                    {formatBDT(tournament.mvpAwardAmount)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

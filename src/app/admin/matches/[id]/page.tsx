"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, AlertCircle, KeyRound, Trophy } from "lucide-react";
import { alertError, apiFetch, ApiError, formatBDT, formatDhakaDate } from "@/lib/api";
import { SlotGrid, type SlotItem, type SlotSummary } from "@/components/SlotGrid";

interface MatchWorkspaceData {
  match: {
    _id: string;
    title: string;
    map: string;
    status: string;
    scheduledAt: string;
    credentialReleaseTime: string;
    payoutsProcessed: boolean;
    tournamentId: { _id: string; title: string; slug: string };
    stageId: string;
  };
  lobbies: { _id: string; name: string; code: string }[];
  slotSummary: SlotSummary;
}

interface MatchRegistration {
  _id: string;
  registrationCode: string;
  status: string;
  slotNumber?: number;
  teamName?: string;
  lobbyId?: { name: string };
  userId?: { username: string; email: string };
  participants: { inGameName: string; freeFireUid: string }[];
}

export default function AdminMatchWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<
    | "overview"
    | "participants"
    | "slots"
    | "room"
    | "results"
    | "announcements"
    | "logs"
  >("overview");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Room details state
  const [roomId, setRoomId] = useState("");
  const [roomPassword, setRoomPassword] = useState("");
  const [releaseTime, setReleaseTime] = useState("");

  // Results state
  const [scoreInputs, setScoreInputs] = useState<
    Record<string, { rank: number; kills: number; isDisqualified: boolean }>
  >({});
  const [previewEntries, setPreviewEntries] = useState<
    {
      registrationId: string;
      participantName: string;
      rank: number;
      kills: number;
      placementPoints: number;
      killPoints: number;
      totalPoints: number;
      prizeAmount: number;
    }[]
  >([]);

  // Announcement state
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");

  const { data: matchData, isLoading } = useQuery({
    queryKey: ["admin-match", id],
    queryFn: () => apiFetch<MatchWorkspaceData>(`/matches/${id}`),
  });

  const { data: participants = [] } = useQuery({
    queryKey: ["admin-match-regs", id],
    queryFn: () => apiFetch<MatchRegistration[]>(`/registrations/match/${id}`),
  });

  const { data: slotData } = useQuery({
    queryKey: ["admin-match-slots", id],
    queryFn: () =>
      apiFetch<{ summary: SlotSummary; slots: SlotItem[] }>(`/slots/match/${id}`),
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ["match-announcements", id],
    queryFn: () =>
      apiFetch<{ _id: string; title: string; body: string; createdAt: string }[]>(
        `/announcements?scope=match&matchId=${id}`
      ),
    enabled: tab === "announcements",
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ["admin-audit-logs"],
    queryFn: () =>
      apiFetch<
        { _id: string; action: string; entityId?: string; reason?: string; createdAt: string }[]
      >("/admin/audit-logs"),
    enabled: tab === "logs",
  });

  useEffect(() => {
    setScoreInputs((prev) => {
      const missing = participants.filter(
        (p) => ["confirmed", "checked_in"].includes(p.status) && !prev[p._id]
      );
      if (missing.length === 0) return prev;
      const next = { ...prev };
      let rank = Math.max(0, ...Object.values(prev).map((v) => v.rank));
      for (const p of missing) next[p._id] = { rank: ++rank, kills: 0, isDisqualified: false };
      return next;
    });
  }, [participants]);

  // Stages and sibling matches, for moving players on to the next round
  const slug = matchData?.match.tournamentId?.slug;
  const { data: tournamentData } = useQuery({
    queryKey: ["admin-match-tournament", slug],
    queryFn: () =>
      apiFetch<{
        stages: { _id: string; name: string }[];
        matches: { _id: string; title: string; stageId: string }[];
      }>(`/tournaments/${slug}`),
    enabled: Boolean(slug),
  });
  const [advanceIds, setAdvanceIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => setAdvanceIds([]), [id]);

  if (isLoading || !matchData) {
    return <div className="h-64 animate-pulse rounded-2xl bg-obsidian-900" />;
  }

  const confirmedRegs = participants.filter((p) =>
    ["confirmed", "checked_in"].includes(p.status)
  );

  const handleStatusChange = async (status: string) => {
    if (
      status === "cancelled" &&
      !window.confirm("Cancel this match and refund all entry fees? This cannot be undone.")
    ) {
      return;
    }
    setFeedback(null);
    try {
      await apiFetch(`/matches/${id}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
      setFeedback({ type: "success", text: `Match status updated to ${status}` });
      queryClient.invalidateQueries({ queryKey: ["admin-match", id] });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to update status",
      });
    }
  };

  const handlePublishRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiFetch(`/room-details/${id}/publish`, {
        method: "POST",
        body: JSON.stringify({
          roomId,
          roomPassword,
          ...(releaseTime ? { credentialReleaseTime: new Date(releaseTime).toISOString() } : {}),
        }),
      });
      setFeedback({ type: "success", text: "Room credentials published securely." });
      queryClient.invalidateQueries({ queryKey: ["admin-match", id] });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to publish room details",
      });
    }
  };

  const buildResultEntries = () =>
    confirmedRegs.map((r) => ({
      registrationId: r._id,
      rank: Number(scoreInputs[r._id]?.rank || 1),
      kills: Number(scoreInputs[r._id]?.kills || 0),
      isDisqualified: Boolean(scoreInputs[r._id]?.isDisqualified),
    }));

  const stages = tournamentData?.stages ?? [];
  const stageIndex = stages.findIndex((s) => s._id === matchData.match.stageId);
  const nextStage = stageIndex >= 0 ? stages[stageIndex + 1] : undefined;
  const nextMatches = (tournamentData?.matches ?? []).filter((m) => m.stageId === nextStage?._id);

  const handleAdvance = async (targetMatchId: string, title: string) => {
    if (!window.confirm(`Move ${advanceIds.length} player(s)/team(s) to ${title}?`)) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch(
        `/tournaments/${matchData.match.tournamentId._id}/stages/${matchData.match.stageId}/advance`,
        { method: "POST", body: JSON.stringify({ targetMatchId, registrationIds: advanceIds }) }
      );
      setAdvanceIds([]);
      setFeedback({ type: "success", text: `Players moved to ${title}.` });
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof ApiError ? err.message : "Could not move players" });
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewResults = async () => {
    setFeedback(null);
    try {
      const res = await apiFetch<{ entries: typeof previewEntries }>(
        `/results/match/${id}/preview`,
        {
          method: "POST",
          body: JSON.stringify({ entries: buildResultEntries() }),
        }
      );
      setPreviewEntries(res.entries);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Preview failed",
      });
    }
  };

  const handleSaveAndPublishResults = async () => {
    const ranking = [...buildResultEntries()]
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 5)
      .map((e) => {
        const reg = confirmedRegs.find((r) => r._id === e.registrationId);
        return `#${e.rank} ${reg?.teamName || reg?.participants[0]?.inGameName} (${e.kills} kills)`;
      })
      .join("\n");
    const note = nextStage ? "This is a qualifying round, so no prize is paid." : "Prizes are paid at once and cannot be undone.";
    if (!window.confirm(`Publish these results?\n\n${ranking}\n\n${note}`)) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch(`/results/match/${id}/draft`, {
        method: "POST",
        body: JSON.stringify({ entries: buildResultEntries() }),
      }).catch((err) => {
        // Already published without payouts: publishing again pays the saved results
        if (!(err instanceof ApiError && err.code === "RESULTS_LOCKED")) throw err;
      });
      const pub = await apiFetch<{ payoutsCreated: number }>(
        `/results/match/${id}/publish`,
        {
          method: "POST",
          body: JSON.stringify({ distributePrizes: true }),
        }
      );
      setFeedback({
        type: "success",
        text: `Results published! ${pub.payoutsCreated} prize payout(s) credited idempotently.`,
      });
      queryClient.invalidateQueries({ queryKey: ["admin-match", id] });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Publish failed",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSlotToggle = async (slot: SlotItem) => {
    if (slot.status === "available" || slot.status === "released") {
      await apiFetch(`/slots/${slot._id}/block`, {
        method: "POST",
        body: JSON.stringify({ reason: "Blocked by admin" }),
      }).catch(alertError);
    } else if (slot.status === "blocked") {
      await apiFetch(`/slots/${slot._id}/unblock`, {
        method: "POST",
        body: JSON.stringify({ reason: "Reopened by admin" }),
      }).catch(alertError);
    }
    queryClient.invalidateQueries({ queryKey: ["admin-match-slots", id] });
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/announcements", {
        method: "POST",
        body: JSON.stringify({
          title: annTitle,
          body: annBody,
          scope: "match",
          matchId: id,
        }),
      });
    } catch (err) {
      return alertError(err);
    }
    setAnnTitle("");
    setAnnBody("");
    queryClient.invalidateQueries({ queryKey: ["match-announcements", id] });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-tactical-400">
          {matchData.match.tournamentId?.title}
        </p>
        <h1 className="font-display text-2xl font-bold text-white">
          {matchData.match.title}
        </h1>
        {(tournamentData?.matches.length ?? 0) > 1 && (
          <div className="my-2 flex flex-wrap gap-2">
            {tournamentData!.matches.map((m) => (
              <Link
                key={m._id}
                href={`/admin/matches/${m._id}`}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  m._id === id ? "border-tactical-500 text-tactical-300" : "border-obsidian-700 text-slate-300"
                }`}
              >
                {m.title}
              </Link>
            ))}
          </div>
        )}
        <p className="text-xs text-slate-400">
          Status: <strong className="text-white">{matchData.match.status}</strong> •{" "}
          Scheduled: {formatDhakaDate(matchData.match.scheduledAt)}
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-xs ${
            feedback.type === "success"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 7 Match Administration Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-obsidian-800 pb-3">
        {[
          { id: "overview", label: "1. Overview" },
          { id: "participants", label: `2. Participants (${participants.length})` },
          { id: "slots", label: "3. Lobbies & Slots" },
          { id: "room", label: "4. Room Details" },
          { id: "results", label: "5. Results & Payouts" },
          { id: "announcements", label: "6. Announcements" },
          { id: "logs", label: "7. Activity Log" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? "bg-tactical-500/20 text-tactical-300 border border-tactical-500/40"
                : "bg-obsidian-900 text-slate-300 hover:bg-obsidian-850"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            Match Lifecycle Control
          </h2>
          <div className="flex flex-wrap gap-2">
            {[
              "registration_open",
              "registration_closed",
              "room_published",
              "check_in",
              "live",
              "awaiting_results",
              "completed",
              "cancelled",
            ].map((st) => (
              <button
                key={st}
                onClick={() => handleStatusChange(st)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize ${
                  matchData.match.status === st
                    ? "border-ember-500 bg-ember-500/20 text-ember-300"
                    : "border-obsidian-700 bg-obsidian-950 text-slate-300 hover:bg-obsidian-850"
                }`}
              >
                {st.replace(/_/g, " ")}
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "participants" && (
        <div className="overflow-x-auto rounded-xl border border-obsidian-800 bg-obsidian-900">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-obsidian-800 text-slate-400">
                <th className="px-4 py-3">Reg Code</th>
                <th className="px-4 py-3">Lobby / Slot</th>
                <th className="px-4 py-3">Participant / Team</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian-800/60">
              {participants.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-mono text-ember-400">
                    {p.registrationCode}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {p.lobbyId?.name || "—"} #{p.slotNumber || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-white">
                      {p.teamName || p.participants[0]?.inGameName}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400">
                      {p.participants.map((m) => `${m.inGameName} (${m.freeFireUid})`).join(", ")}
                    </div>
                  </td>
                  <td className="px-4 py-3 capitalize">{p.status}</td>
                  <td className="px-4 py-3 text-right">
                    {p.status === "pending_approval" && (
                      <button
                        onClick={async () => {
                          await apiFetch(`/registrations/${p._id}/approve`, {
                            method: "POST",
                          }).catch(alertError);
                          queryClient.invalidateQueries({
                            queryKey: ["admin-match-regs", id],
                          });
                        }}
                        className="rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "slots" && slotData && (
        <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Click any open slot to block it, or any blocked slot to reopen it.
            </p>
            <button
              onClick={async () => {
                await apiFetch(`/slots/match/${id}/release-expired`, {
                  method: "POST",
                }).catch(alertError);
                queryClient.invalidateQueries({ queryKey: ["admin-match-slots", id] });
              }}
              className="rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-1.5 text-xs font-semibold text-slate-300"
            >
              Release Expired Reservations
            </button>
          </div>
          <SlotGrid
            slots={slotData.slots}
            summary={slotData.summary}
            onSelectSlot={handleSlotToggle}
          />
        </div>
      )}

      {tab === "room" && (
        <form
          onSubmit={handlePublishRoom}
          className="max-w-lg rounded-xl border border-obsidian-800 bg-obsidian-900 p-6 space-y-4"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <KeyRound className="h-5 w-5 text-tactical-400" />
            Publish Custom Room Credentials
          </h2>
          <input
            type="text"
            required
            placeholder="Free Fire Room ID"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 font-mono text-sm text-white"
          />
          <input
            type="text"
            required
            placeholder="Room Password"
            value={roomPassword}
            onChange={(e) => setRoomPassword(e.target.value)}
            className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 font-mono text-sm text-white"
          />
          <div>
            <label className="block text-xs text-slate-400">
              Release Time Override (Optional)
            </label>
            <input
              type="datetime-local"
              value={releaseTime}
              onChange={(e) => setReleaseTime(e.target.value)}
              className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-tactical-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-tactical-500"
          >
            Save &amp; Publish Room Credentials
          </button>
        </form>
      )}

      {tab === "results" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Trophy className="h-5 w-5 text-amber-400" />
              Enter Match Rankings &amp; Kills
            </h2>
            <div className="mt-4 space-y-2.5">
              {confirmedRegs.map((reg) => (
                <div
                  key={reg._id}
                  className="grid items-center gap-3 rounded-lg border border-obsidian-800 bg-obsidian-950 p-3 sm:grid-cols-4"
                >
                  <div className="text-xs font-semibold text-white">
                    {reg.teamName || reg.participants[0]?.inGameName}{" "}
                    <span className="font-mono text-slate-400">
                      (#{reg.slotNumber})
                    </span>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Rank</label>
                    <input
                      type="number"
                      min={1}
                      value={scoreInputs[reg._id]?.rank ?? 1}
                      onChange={(e) =>
                        setScoreInputs((prev) => ({
                          ...prev,
                          [reg._id]: {
                            ...prev[reg._id],
                            rank: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full rounded border border-obsidian-700 bg-obsidian-900 px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Kills</label>
                    <input
                      type="number"
                      min={0}
                      value={scoreInputs[reg._id]?.kills ?? 0}
                      onChange={(e) =>
                        setScoreInputs((prev) => ({
                          ...prev,
                          [reg._id]: {
                            ...prev[reg._id],
                            kills: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full rounded border border-obsidian-700 bg-obsidian-900 px-2.5 py-1.5 font-mono text-xs text-white"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={scoreInputs[reg._id]?.isDisqualified ?? false}
                      onChange={(e) =>
                        setScoreInputs((prev) => ({
                          ...prev,
                          [reg._id]: {
                            ...prev[reg._id],
                            isDisqualified: e.target.checked,
                          },
                        }))
                      }
                    />
                    Disqualified
                  </label>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handlePreviewResults}
                className="rounded-xl border border-tactical-500/40 bg-tactical-500/10 px-5 py-2.5 text-xs font-bold text-tactical-300"
              >
                Preview Scoring &amp; Prizes
              </button>
              <button
                type="button"
                onClick={handleSaveAndPublishResults}
                disabled={busy}
                className="disabled:opacity-50 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-600"
              >
                Publish Results &amp; Distribute Prizes
              </button>
            </div>
          </div>

          {nextStage && (
            <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-white">
                Move players to {nextStage.name}
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {confirmedRegs.map((reg) => (
                  <label key={reg._id} className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={advanceIds.includes(reg._id)}
                      onChange={(e) =>
                        setAdvanceIds((prev) =>
                          e.target.checked ? [...prev, reg._id] : prev.filter((x) => x !== reg._id)
                        )
                      }
                    />
                    {reg.teamName || reg.participants[0]?.inGameName}
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {nextMatches.map((m) => (
                  <button
                    key={m._id}
                    type="button"
                    disabled={busy || advanceIds.length === 0}
                    onClick={() => handleAdvance(m._id, m.title)}
                    className="rounded-lg bg-ember-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    Move to {m.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {previewEntries.length > 0 && (
            <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6">
              <h3 className="font-display text-base font-bold text-white">
                Calculated Score Preview
              </h3>
              <table className="mt-3 w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-obsidian-800 text-slate-400">
                    <th className="py-2">Rank</th>
                    <th className="py-2">Participant</th>
                    <th className="py-2 text-right">Kills</th>
                    <th className="py-2 text-right">Placement</th>
                    <th className="py-2 text-right">Total Pts</th>
                    <th className="py-2 text-right">Prize</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-obsidian-800/60">
                  {previewEntries.map((e) => (
                    <tr key={e.registrationId}>
                      <td className="py-2 font-mono font-bold text-amber-400">
                        #{e.rank}
                      </td>
                      <td className="py-2 font-semibold text-white">
                        {e.participantName}
                      </td>
                      <td className="py-2 text-right font-mono">{e.kills}</td>
                      <td className="py-2 text-right font-mono">
                        {e.placementPoints}
                      </td>
                      <td className="py-2 text-right font-mono font-bold text-tactical-400">
                        {e.totalPoints}
                      </td>
                      <td className="py-2 text-right font-mono text-emerald-400">
                        {formatBDT(e.prizeAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "announcements" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handlePostAnnouncement}
            className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5 space-y-3"
          >
            <h3 className="font-display text-base font-bold text-white">
              Post Match Notice
            </h3>
            <input
              type="text"
              required
              placeholder="Title"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
            <textarea
              required
              rows={3}
              placeholder="Notice message..."
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded-lg bg-ember-500 px-4 py-2 text-xs font-bold text-white"
            >
              Publish Notice
            </button>
          </form>

          <div className="space-y-3">
            {announcements.map((a) => (
              <div
                key={a._id}
                className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-4"
              >
                <h4 className="text-sm font-bold text-white">{a.title}</h4>
                <p className="mt-1 text-xs text-slate-300">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "logs" && (
        <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6">
          <h3 className="font-display text-base font-bold text-white">
            Audit Trail
          </h3>
          <div className="mt-4 space-y-2 text-xs">
            {auditLogs
              .filter((l) => !l.entityId || l.entityId === id)
              .slice(0, 20)
              .map((l) => (
                <div
                  key={l._id}
                  className="flex justify-between border-b border-obsidian-800 py-2"
                >
                  <span className="font-mono text-tactical-400">{l.action}</span>
                  <span className="text-slate-400">
                    {formatDhakaDate(l.createdAt)}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Settings2 } from "lucide-react";
import { alertError, apiFetch, formatBDT, formatDhakaDate } from "@/lib/api";

interface AdminTournamentRow {
  _id: string;
  title: string;
  slug: string;
  tournamentType: string;
  gameModeCode: string;
  entryFee: number;
  totalPrizePool: number;
  startsAt: string;
  status: string;
  primaryMatchId?: string;
  slotSummary?: { bookedSlots: number; totalSlots: number };
}

export default function AdminTournamentsPage() {
  const queryClient = useQueryClient();
  const { data: tournaments = [], isLoading } = useQuery({
    queryKey: ["admin-tournaments"],
    queryFn: () => apiFetch<AdminTournamentRow[]>("/tournaments?limit=50&includeAll=true"),
  });

  const updateStatus = async (id: string, status: string) => {
    if (
      status === "cancelled" &&
      !window.confirm("Cancel this tournament and refund all entry fees? This cannot be undone.")
    ) {
      return;
    }
    await apiFetch(`/tournaments/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    }).catch(alertError);
    queryClient.invalidateQueries({ queryKey: ["admin-tournaments"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Tournament Administration
          </h1>
          <p className="text-xs text-slate-400">
            Create tournaments, manage lifecycle states, and open match workspaces.
          </p>
        </div>
        <Link
          href="/admin/tournaments/new"
          className="inline-flex items-center gap-2 rounded-xl bg-ember-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-ember-600"
        >
          <Plus className="h-4 w-4" />
          Create Tournament
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-obsidian-800 bg-obsidian-900">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-obsidian-800 text-slate-400">
              <th className="px-4 py-3">Tournament</th>
              <th className="px-4 py-3">Mode / Type</th>
              <th className="px-4 py-3">Fee / Prize</th>
              <th className="px-4 py-3">Slots</th>
              <th className="px-4 py-3">Starts (BST)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Match Workspace</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-obsidian-800/60">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  Loading tournaments...
                </td>
              </tr>
            ) : (
              tournaments.map((t) => (
                <tr key={t._id} className="hover:bg-obsidian-850/50">
                  <td className="px-4 py-3 font-semibold text-white">{t.title}</td>
                  <td className="px-4 py-3 uppercase text-slate-300">
                    {t.gameModeCode} • {t.tournamentType}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {t.entryFee === 0 ? "FREE" : formatBDT(t.entryFee)} /{" "}
                    <span className="text-amber-400">
                      {formatBDT(t.totalPrizePool)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {t.slotSummary
                      ? `${t.slotSummary.bookedSlots}/${t.slotSummary.totalSlots}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-400">
                    {formatDhakaDate(t.startsAt)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={t.status}
                      onChange={(e) => updateStatus(t._id, e.target.value)}
                      className="rounded border border-obsidian-700 bg-obsidian-950 px-2 py-1 text-xs text-white"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="registration_open">Reg Open</option>
                      <option value="registration_closed">Reg Closed</option>
                      <option value="full">Full</option>
                      <option value="paused">Paused</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="archived">Archived</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {t.primaryMatchId && (
                      <Link
                        href={`/admin/matches/${t.primaryMatchId}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-tactical-500/40 bg-tactical-500/10 px-3 py-1.5 font-semibold text-tactical-300 hover:bg-tactical-500/20"
                      >
                        <Settings2 className="h-3.5 w-3.5" />
                        Manage Match
                      </Link>
                    )}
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

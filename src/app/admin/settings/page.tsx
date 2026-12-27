"use client";

import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { alertError, apiFetch } from "@/lib/api";

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();

  const { data: modes = [] } = useQuery({
    queryKey: ["admin-game-modes"],
    queryFn: () =>
      apiFetch<
        {
          _id: string;
          code: string;
          name: string;
          teamSize: number;
          defaultSlotsPerLobby: number;
          isEnabled: boolean;
        }[]
      >("/game-modes?includeDisabled=true"),
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ["admin-scoring-profiles"],
    queryFn: () =>
      apiFetch<
        { _id: string; name: string; pointsPerKill: number; isDefault: boolean }[]
      >("/admin/scoring-profiles"),
  });

  const toggleMode = async (id: string, isEnabled: boolean) => {
    await apiFetch(`/game-modes/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isEnabled: !isEnabled }),
    }).catch(alertError);
    queryClient.invalidateQueries({ queryKey: ["admin-game-modes"] });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          Platform Settings &amp; Modes
        </h1>
        <p className="text-xs text-slate-400">
          Configure Free Fire game modes and scoring profiles.
        </p>
      </div>

      {/* Game Modes */}
      <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6">
        <h2 className="font-display text-lg font-bold text-white">
          Game Modes Configuration
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modes.map((m) => (
            <div
              key={m._id}
              className="flex items-center justify-between rounded-lg border border-obsidian-800 bg-obsidian-950 p-4"
            >
              <div>
                <p className="text-sm font-bold text-white">{m.name}</p>
                <p className="font-mono text-[11px] text-slate-400">
                  Team: {m.teamSize} • Default Slots: {m.defaultSlotsPerLobby}
                </p>
              </div>
              <button
                onClick={() => toggleMode(m._id, m.isEnabled)}
                className={`rounded px-2.5 py-1 text-xs font-bold ${
                  m.isEnabled
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-slate-700 text-slate-300"
                }`}
              >
                {m.isEnabled ? "Enabled" : "Disabled"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Scoring Profiles */}
      <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6">
        <h2 className="font-display text-lg font-bold text-white">
          Scoring Profiles
        </h2>
        <div className="mt-4 space-y-2">
          {profiles.map((p) => (
            <div
              key={p._id}
              className="flex items-center justify-between rounded-lg border border-obsidian-800 bg-obsidian-950 px-4 py-3 text-xs"
            >
              <span className="font-semibold text-white">{p.name}</span>
              <span className="font-mono text-tactical-400">
                {p.pointsPerKill} pt / kill {p.isDefault ? "• Default" : ""}
              </span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

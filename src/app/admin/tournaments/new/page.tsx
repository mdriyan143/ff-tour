"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loader2, AlertCircle } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";

interface GameMode {
  _id: string;
  code: string;
  name: string;
  teamSize: number;
  registrationUnit: "player" | "team";
  defaultSlotsPerLobby: number;
}

export default function NewTournamentWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data: modes = [] } = useQuery({
    queryKey: ["game-modes"],
    queryFn: () => apiFetch<GameMode[]>("/game-modes"),
  });

  // datetime-local inputs expect local time, not UTC
  const nowIso = (hoursOffset: number) => {
    const date = new Date(Date.now() + hoursOffset * 3600 * 1000);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const [form, setForm] = useState({
    title: "",
    shortDescription: "",
    fullRules:
      "No emulators or third-party hacks. Join the custom room 10 minutes before match start.",
    tournamentType: "paid",
    structureType: "single_match",
    gameModeId: "",
    map: "Bermuda",
    organizerName: "E SPORTS Hub Official",
    lobbyCount: 1,
    slotsPerLobby: 48,
    allowManualSlotSelection: false,
    waitingListEnabled: true,
    registrationOpensAt: nowIso(0),
    registrationClosesAt: nowIso(24),
    startsAt: nowIso(26),
    entryFee: 50,
    entryFeeUnit: "player",
    totalPrizePool: 1500,
    isGuaranteedPrize: true,
    firstPrize: 900,
    secondPrize: 400,
    thirdPrize: 200,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const modeId = form.gameModeId || modes[0]?._id;
    if (!modeId) {
      setError("Please select a valid game mode.");
      return;
    }

    const prizeDistribution = [
      { position: 1, label: "1st Place", amount: Number(form.firstPrize) },
      { position: 2, label: "2nd Place", amount: Number(form.secondPrize) },
      { position: 3, label: "3rd Place", amount: Number(form.thirdPrize) },
    ].filter((p) => p.amount > 0);

    setSubmitting(true);
    try {
      await apiFetch("/tournaments", {
        method: "POST",
        body: JSON.stringify({
          title: form.title,
          shortDescription: form.shortDescription,
          fullRules: form.fullRules,
          tournamentType: form.tournamentType,
          structureType: form.structureType,
          gameModeId: modeId,
          map: form.map,
          organizerName: form.organizerName,
          lobbyCount: Number(form.lobbyCount),
          slotsPerLobby: Number(form.slotsPerLobby),
          allowManualSlotSelection: form.allowManualSlotSelection,
          waitingListEnabled: form.waitingListEnabled,
          registrationOpensAt: new Date(form.registrationOpensAt).toISOString(),
          registrationClosesAt: new Date(form.registrationClosesAt).toISOString(),
          startsAt: new Date(form.startsAt).toISOString(),
          entryFee: form.tournamentType === "free" ? 0 : Number(form.entryFee),
          entryFeeUnit: form.entryFeeUnit,
          totalPrizePool: Number(form.totalPrizePool),
          isGuaranteedPrize: form.isGuaranteedPrize,
          prizeDistribution,
          publishImmediately: true,
        }),
      });
      router.push("/admin/tournaments");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create tournament");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          Create Tournament Wizard
        </h1>
        <p className="text-xs text-slate-400">
          Step {step} of 3 — Configure format, capacity, schedule, and prizes.
        </p>
      </div>

      <div className="flex gap-2">
        {[1, 2, 3].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStep(s)}
            className={`flex-1 rounded-lg py-2 text-xs font-bold ${
              step === s
                ? "bg-tactical-500/20 text-tactical-300 border border-tactical-500/40"
                : "bg-obsidian-900 text-slate-400 border border-obsidian-800"
            }`}
          >
            {s === 1 ? "1. Basic & Mode" : s === 2 ? "2. Capacity & Schedule" : "3. Fees & Prizes"}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6 space-y-4"
      >
        {step === 1 && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Tournament Title
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Dhaka Weekend Squad Cup"
                className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Short Description
              </label>
              <input
                type="text"
                required
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Tournament Type
                </label>
                <select
                  value={form.tournamentType}
                  onChange={(e) => setForm({ ...form, tournamentType: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
                >
                  <option value="free">Free Match</option>
                  <option value="paid">Paid Match</option>
                  <option value="daily">Daily Tournament</option>
                  <option value="championship">Championship</option>
                  <option value="sponsored">Sponsored Event</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Game Mode
                </label>
                <select
                  value={form.gameModeId || modes[0]?._id || ""}
                  onChange={(e) => {
                    const selected = modes.find((m) => m._id === e.target.value);
                    setForm({
                      ...form,
                      gameModeId: e.target.value,
                      slotsPerLobby: selected?.defaultSlotsPerLobby || 48,
                      entryFeeUnit: selected?.registrationUnit || "player",
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
                >
                  {modes.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">Map</label>
                <select
                  value={form.map}
                  onChange={(e) => setForm({ ...form, map: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
                >
                  <option value="Bermuda">Bermuda</option>
                  <option value="Purgatory">Purgatory</option>
                  <option value="Kalahari">Kalahari</option>
                  <option value="Alpine">Alpine</option>
                  <option value="Nexterra">Nexterra</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Full Rules
              </label>
              <textarea
                rows={3}
                value={form.fullRules}
                onChange={(e) => setForm({ ...form, fullRules: e.target.value })}
                className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-xl bg-ember-500 px-6 py-2.5 text-sm font-bold text-white"
            >
              Next: Capacity &amp; Schedule
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Number of Lobbies
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={form.lobbyCount}
                  onChange={(e) => setForm({ ...form, lobbyCount: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Slots per Lobby
                </label>
                <input
                  type="number"
                  min={2}
                  max={100}
                  value={form.slotsPerLobby}
                  onChange={(e) => setForm({ ...form, slotsPerLobby: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Reg Opens (Local)
                </label>
                <input
                  type="datetime-local"
                  value={form.registrationOpensAt}
                  onChange={(e) => setForm({ ...form, registrationOpensAt: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Reg Closes (Local)
                </label>
                <input
                  type="datetime-local"
                  value={form.registrationClosesAt}
                  onChange={(e) => setForm({ ...form, registrationClosesAt: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Match Starts (Local)
                </label>
                <input
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 text-xs text-slate-300">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.allowManualSlotSelection}
                  onChange={(e) =>
                    setForm({ ...form, allowManualSlotSelection: e.target.checked })
                  }
                />
                Allow players to pick slot manually
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.waitingListEnabled}
                  onChange={(e) =>
                    setForm({ ...form, waitingListEnabled: e.target.checked })
                  }
                />
                Enable Waiting List when full
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border border-obsidian-700 px-5 py-2.5 text-sm font-semibold text-slate-300"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="rounded-xl bg-ember-500 px-6 py-2.5 text-sm font-bold text-white"
              >
                Next: Fees &amp; Prizes
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Entry Fee (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={form.tournamentType === "free"}
                  value={form.tournamentType === "free" ? 0 : form.entryFee}
                  onChange={(e) => setForm({ ...form, entryFee: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Total Prize Pool (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.totalPrizePool}
                  onChange={(e) => setForm({ ...form, totalPrizePool: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  1st Place Prize
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.firstPrize}
                  onChange={(e) => setForm({ ...form, firstPrize: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  2nd Place Prize
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.secondPrize}
                  onChange={(e) => setForm({ ...form, secondPrize: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  3rd Place Prize
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.thirdPrize}
                  onChange={(e) => setForm({ ...form, thirdPrize: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-xl border border-obsidian-700 px-5 py-2.5 text-sm font-semibold text-slate-300"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Publish Tournament
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

"use client";

import { t } from "@/lib/i18n";
import React from "react";

export interface SlotItem {
  _id: string;
  lobbyId: string;
  slotNumber: number;
  status: "available" | "reserved" | "booked" | "checked_in" | "released" | "blocked";
  blockReason?: string;
  registrationId?: {
    _id: string;
    registrationCode: string;
    teamName?: string;
    participants?: { inGameName: string; freeFireUid: string }[];
  };
}

export interface SlotSummary {
  totalSlots: number;
  bookedSlots: number;
  checkedInSlots: number;
  reservedSlots: number;
  blockedSlots: number;
  availableSlots: number;
  remainingSlots: number;
  waitlistCount: number;
}

interface SlotGridProps {
  slots: SlotItem[];
  summary: SlotSummary;
  selectable?: boolean;
  selectedSlotId?: string | null;
  onSelectSlot?: (slot: SlotItem) => void;
}

const STATUS_STYLES: Record<SlotItem["status"], string> = {
  available:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400 hover:bg-emerald-500/15",
  released:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400 hover:bg-emerald-500/15",
  reserved:
    "border-amber-500/40 bg-amber-500/15 text-amber-200",
  booked:
    "border-ember-500/40 bg-ember-500/15 text-ember-100",
  checked_in:
    "border-tactical-500/50 bg-tactical-500/20 text-tactical-200",
  blocked:
    "border-slate-700/80 bg-slate-800/70 text-slate-500",
};

export function SlotGrid({
  slots,
  summary,
  selectable = false,
  selectedSlotId,
  onSelectSlot,
}: SlotGridProps) {
  return (
    <div className="space-y-5">
      {/* Live authoritative counters */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
        <div className="rounded-xl border border-white/[0.07] bg-obsidian-950/70 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {t("Total Slots")}
          </p>
          <p className="tabular-nums mt-1 font-mono text-xl font-bold text-white">
            {summary.totalSlots}
          </p>
        </div>
        <div className="rounded-xl border border-ember-500/30 bg-ember-500/10 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ember-300">
            {t("Booked")}
          </p>
          <p className="tabular-nums mt-1 font-mono text-xl font-bold text-ember-200">
            {summary.bookedSlots}
          </p>
        </div>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            {t("Reserved")}
          </p>
          <p className="tabular-nums mt-1 font-mono text-xl font-bold text-amber-200">
            {summary.reservedSlots}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            {t("Available")}
          </p>
          <p className="tabular-nums mt-1 font-mono text-xl font-bold text-emerald-200">
            {summary.availableSlots}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.07] bg-obsidian-950/70 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {t("Waitlist")}
          </p>
          <p className="tabular-nums mt-1 font-mono text-xl font-bold text-slate-200">
            {summary.waitlistCount}
          </p>
        </div>
      </div>

      {/* Accessible Legend */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-white/[0.05] bg-obsidian-950/50 px-3.5 py-2.5 text-xs text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />{" "}{t("Available")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />{" "}{t("Reserved (Pending)")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-ember-500" />{" "}{t("Booked")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-tactical-400" />{" "}{t("Checked In")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />{" "}{t("Blocked")}
        </span>
      </div>

      {/* Slot Grid */}
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
        {slots.map((slot) => {
          const isAvailable = slot.status === "available" || slot.status === "released";
          const isSelected = selectedSlotId === slot._id;
          const label =
            slot.registrationId?.teamName ||
            slot.registrationId?.participants?.[0]?.inGameName ||
            (slot.status === "blocked" ? "Blocked" : isAvailable ? "Open" : slot.status);

          return (
            <button
              key={slot._id}
              type="button"
              disabled={!onSelectSlot || (selectable && !isAvailable)}
              onClick={() => onSelectSlot?.(slot)}
              title={`Slot #${slot.slotNumber} — ${label} (${slot.status})`}
              className={`group relative flex flex-col items-start justify-between rounded-xl border p-2.5 text-left transition-all ${
                STATUS_STYLES[slot.status]
              } ${
                isSelected
                  ? "ring-2 ring-ember-400 ring-offset-2 ring-offset-obsidian-950"
                  : ""
              } ${
                onSelectSlot && (!selectable || isAvailable)
                  ? "cursor-pointer"
                  : "cursor-default"
              }`}
            >
              <span className="tabular-nums font-mono text-xs font-bold">
                #{String(slot.slotNumber).padStart(2, "0")}
              </span>
              <span className="mt-1.5 w-full truncate text-[11px] font-medium opacity-90">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

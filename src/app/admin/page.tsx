"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, Trophy, Wallet, Activity } from "lucide-react";
import { apiFetch, formatBDT, formatDhakaDate } from "@/lib/api";

interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  publishedTournaments: number;
  openTournaments: number;
  liveMatches: number;
  completedMatches: number;
  totalRegistrations: number;
  availableSlots: number;
  bookedSlots: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  entryFeeRevenue: number;
  prizePayouts: number;
  recentActivity: {
    _id: string;
    action: string;
    entityType: string;
    actorRole: string;
    actorId?: { username: string };
    createdAt: string;
  }[];
}

export default function AdminOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => apiFetch<AdminOverview>("/admin/overview"),
  });

  if (isLoading || !data) {
    return <div className="h-64 animate-pulse rounded-2xl bg-obsidian-900" />;
  }

  const kpis = [
    { label: "Total Users", value: data.totalUsers, sub: `${data.activeUsers} active`, icon: Users },
    {
      label: "Tournaments",
      value: data.publishedTournaments,
      sub: `${data.openTournaments} reg open`,
      icon: Trophy,
    },
    {
      label: "Slot Utilization",
      value: `${data.bookedSlots} booked`,
      sub: `${data.availableSlots} available`,
      icon: Activity,
    },
    {
      label: "Entry Revenue",
      value: formatBDT(data.entryFeeRevenue),
      sub: `Payouts: ${formatBDT(data.prizePayouts)}`,
      icon: Wallet,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          Platform Overview
        </h1>
        <p className="text-xs text-slate-400">
          Real-time operations, slot capacity, and financial summary.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-400">{k.label}</p>
                <Icon className="h-4 w-4 text-tactical-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-white">
                {k.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{k.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
          <p className="text-xs font-semibold uppercase text-amber-400">
            Pending Deposits
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-white">
            {data.pendingDeposits}
          </p>
        </div>
        <div className="rounded-xl border border-ember-500/30 bg-ember-500/5 p-5">
          <p className="text-xs font-semibold uppercase text-ember-400">
            Pending Withdrawals
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-white">
            {data.pendingWithdrawals}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6">
        <h2 className="font-display text-lg font-bold text-white">
          Recent Admin Activity Log
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-obsidian-800 text-slate-400">
                <th className="py-2">Time</th>
                <th className="py-2">Actor</th>
                <th className="py-2">Action</th>
                <th className="py-2">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian-800/60">
              {data.recentActivity.map((log) => (
                <tr key={log._id} className="text-slate-200">
                  <td className="py-2.5 text-slate-400">
                    {formatDhakaDate(log.createdAt)}
                  </td>
                  <td className="py-2.5 font-semibold">
                    {log.actorId?.username || log.actorRole}
                  </td>
                  <td className="py-2.5 font-mono text-tactical-400">
                    {log.action}
                  </td>
                  <td className="py-2.5">{log.entityType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

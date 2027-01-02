"use client";

import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { alertError, apiFetch, formatBDT, formatDhakaDate } from "@/lib/api";

export default function AdminFinancePage() {
  const queryClient = useQueryClient();

  const { data: payments = [] } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () =>
      apiFetch<
        {
          _id: string;
          amount: number;
          provider: string;
          purpose: string;
          gatewayTransactionId?: string;
          senderPhone?: string;
          status: string;
          userId?: { username: string; email: string };
          createdAt: string;
        }[]
      >("/admin/payments"),
  });

  const { data: withdrawals = [] } = useQuery({
    queryKey: ["admin-withdrawals"],
    queryFn: () =>
      apiFetch<
        {
          _id: string;
          amount: number;
          method: string;
          accountNumber: string;
          status: string;
          userId?: { username: string; email: string };
          createdAt: string;
        }[]
      >("/admin/withdrawals"),
  });

  const [busy, setBusy] = React.useState(false);

  const verifyPayment = async (id: string, action: "verify" | "reject") => {
    const p = payments.find((x) => x._id === id);
    const verb = action === "verify" ? "Approve" : "Reject";
    if (!window.confirm(`${verb} ${formatBDT(p?.amount ?? 0)} from ${p?.userId?.username} (TrxID ${p?.gatewayTransactionId || "N/A"})?`)) return;
    setBusy(true);
    await apiFetch(`/admin/payments/${id}/verify`, {
      method: "POST",
      body: JSON.stringify({ action }),
    }).catch(alertError);
    await queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
    setBusy(false);
  };

  const processWithdrawal = async (id: string, action: "paid" | "rejected") => {
    const w = withdrawals.find((x) => x._id === id);
    const verb = action === "paid" ? "Mark as paid" : "Reject and refund";
    if (!window.confirm(`${verb}: ${formatBDT(w?.amount ?? 0)} to ${w?.method} ${w?.accountNumber} (${w?.userId?.username})?`)) return;
    setBusy(true);
    await apiFetch(`/withdrawals/${id}/process`, {
      method: "POST",
      body: JSON.stringify({ action }),
    }).catch(alertError);
    await queryClient.invalidateQueries({ queryKey: ["admin-withdrawals"] });
    setBusy(false);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          Financial Administration
        </h1>
        <p className="text-xs text-slate-400">
          Verify bKash/Nagad deposits and process player withdrawal requests.
        </p>
      </div>

      {/* Deposits */}
      <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6">
        <h2 className="font-display text-lg font-bold text-white">
          Deposit &amp; Payment Verification
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-obsidian-800 text-slate-400">
                <th className="py-2">User</th>
                <th className="py-2">Provider / TrxID</th>
                <th className="py-2">Amount</th>
                <th className="py-2">Status</th>
                <th className="py-2">Date</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian-800/60">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="py-2.5 font-semibold text-white">
                    {p.userId?.username}
                  </td>
                  <td className="py-2.5 font-mono">
                    {p.provider} • {p.gatewayTransactionId || "N/A"}
                    {p.senderPhone ? ` • from ${p.senderPhone}` : ""}
                  </td>
                  <td className="py-2.5 font-mono font-bold text-emerald-400">
                    {formatBDT(p.amount)}
                  </td>
                  <td className="py-2.5 capitalize">{p.status}</td>
                  <td className="py-2.5 text-slate-400">
                    {formatDhakaDate(p.createdAt)}
                  </td>
                  <td className="py-2.5 text-right space-x-2">
                    {p.status === "pending" && (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => verifyPayment(p._id, "verify")}
                          className="rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Approve
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => verifyPayment(p._id, "reject")}
                          className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Withdrawals */}
      <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6">
        <h2 className="font-display text-lg font-bold text-white">
          Withdrawal Requests
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-obsidian-800 text-slate-400">
                <th className="py-2">User</th>
                <th className="py-2">Method &amp; Account</th>
                <th className="py-2">Amount</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-obsidian-800/60">
              {withdrawals.map((w) => (
                <tr key={w._id}>
                  <td className="py-2.5 font-semibold text-white">
                    {w.userId?.username}
                  </td>
                  <td className="py-2.5 font-mono">
                    {w.method.toUpperCase()} • {w.accountNumber}
                  </td>
                  <td className="py-2.5 font-mono font-bold text-amber-400">
                    {formatBDT(w.amount)}
                  </td>
                  <td className="py-2.5 capitalize">{w.status}</td>
                  <td className="py-2.5 text-right space-x-2">
                    {w.status === "pending" && (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => processWithdrawal(w._id, "paid")}
                          className="rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Mark Paid
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => processWithdrawal(w._id, "rejected")}
                          className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Reject &amp; Refund
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

"use client";

import { t } from "@/lib/i18n";
import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { apiFetch, formatBDT } from "@/lib/api";
import { useWallet } from "@/lib/useWallet";
import { cardClass, inputClass, PageTitle, primaryButton, SignInGate } from "@/components/ui";

export default function WithdrawPage() {
  return (
    <SignInGate>
      <Withdraw />
    </SignInGate>
  );
}

function Withdraw() {
  const queryClient = useQueryClient();
  const { data: wallet } = useWallet();
  const [method, setMethod] = useState("bkash");
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const balance = wallet?.availableBalance ?? 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm(`Withdraw ৳${amount} to ${method} number ${account}?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      await apiFetch("/withdrawals", {
        method: "POST",
        body: JSON.stringify({ amount: Number(amount), method, accountNumber: account }),
      });
      setAmount("");
      setMessage({ ok: true, text: "Request sent. The money is on hold until admin pays it." });
      for (const key of ["wallet", "my-withdrawals", "wallet-ledger"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Withdrawal failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-5">
      <PageTitle title={t("Withdraw")} back="/wallet" />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={t("Withdraw method")}>
          {["bkash", "nagad", "rocket"].map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={method === m}
              onClick={() => setMethod(m)}
              className={`min-h-14 rounded-xl border text-sm font-bold ${
                method === m ? "border-tactical-500 bg-tactical-500/15 text-tactical-400" : "border-obsidian-700 text-slate-300"
              }`}
            >
              {m === "bkash" ? t("bKash") : t(m[0].toUpperCase() + m.slice(1))}
            </button>
          ))}
        </div>
        <div className={`${cardClass} space-y-3`}>
          <p className="text-sm text-slate-400">
            {t("Available:")}{" "}<strong className="font-mono text-emerald-400">{formatBDT(balance)}</strong>{" "}{t("· Minimum ৳50")}
          </p>
          <input
            type="number"
            inputMode="numeric"
            min={50}
            max={Math.min(50000, balance)}
            required
            placeholder={t("Amount (৳)")}
            aria-label={t("Amount")}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={`${inputClass} font-mono`}
          />
          <input
            type="tel"
            inputMode="numeric"
            required
            minLength={6}
            placeholder={t("Your account number (01XXXXXXXXX)")}
            aria-label={t("Account number")}
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            className={`${inputClass} font-mono`}
          />
        </div>
        {message && (
          <p role="status" className={`text-sm ${message.ok ? "text-emerald-300" : "text-rose-300"}`}>
            {message.text}
          </p>
        )}
        <button type="submit" disabled={busy || balance < 50} className={primaryButton}>
          {balance < 50 ? t("You need at least ৳50") : busy ? t("Please wait…") : t("Request withdrawal")}
        </button>
      </form>
    </div>
  );
}

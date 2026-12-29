"use client";

import { t } from "@/lib/i18n";
import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { apiFetch, formatBDT, formatDhakaDate } from "@/lib/api";
import { useWallet } from "@/lib/useWallet";
import { cardClass, PageTitle, SignInGate } from "@/components/ui";

const RESULTS: Record<string, [boolean, string]> = {
  success: [true, "Payment successful. Your balance has been added."],
  review: [true, "Payment received and waiting for verification."],
  failed: [false, "Payment failed. No balance was added."],
  cancelled: [false, "Payment cancelled."],
};

interface Request {
  _id: string;
  amount: number;
  status: string;
  createdAt: string;
  provider?: string;
  method?: string;
  purpose?: string;
}

export default function WalletPage() {
  return (
    <Suspense fallback={null}>
      <SignInGate>
        <WalletHome />
      </SignInGate>
    </Suspense>
  );
}

function WalletHome() {
  const result = RESULTS[useSearchParams().get("payment") ?? ""];
  const { data: wallet } = useWallet();
  const { data: deposits = [] } = useQuery({
    queryKey: ["my-payments"],
    queryFn: () => apiFetch<Request[]>("/payments/my"),
  });
  const { data: withdrawals = [] } = useQuery({
    queryKey: ["my-withdrawals"],
    queryFn: () => apiFetch<Request[]>("/withdrawals/my"),
  });
  const { data: ledger = [] } = useQuery({
    queryKey: ["wallet-ledger"],
    queryFn: () =>
      apiFetch<
        { _id: string; type: string; direction: "credit" | "debit"; amount: number; createdAt: string }[]
      >("/wallet/ledger"),
  });

  const requests = [
    ...deposits.filter((d) => d.purpose === "wallet_deposit").map((d) => ({ ...d, kind: "Add money" })),
    ...withdrawals.map((w) => ({ ...w, kind: "Withdraw" })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10);

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-5">
      <PageTitle title={t("Wallet")} />
      {result && (
        <p
          role="status"
          className={`rounded-xl border p-3 text-sm ${
            result[0]
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-300"
          }`}
        >
          {t(result[1])}
        </p>
      )}
      <div className={`${cardClass} text-center`}>
        <p className="text-sm text-slate-400">{t("Available balance")}</p>
        <p className="mt-1 font-mono text-4xl font-bold text-emerald-400">{formatBDT(wallet?.availableBalance ?? 0)}</p>
        <p className="mt-2 text-xs text-slate-400">
          {t("On hold")}{" "}{formatBDT(wallet?.lockedBalance ?? 0)}{" "}{t("· Prize won")}{" "}{formatBDT(wallet?.totalPrizeWon ?? 0)}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/wallet/add"
          className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl bg-ember-500 font-bold text-white"
        >
          <ArrowDownToLine className="h-7 w-7" />
          {t("Add Money")}
        </Link>
        <Link
          href="/wallet/withdraw"
          className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl bg-tactical-600 font-bold text-white"
        >
          <ArrowUpFromLine className="h-7 w-7" />
          {t("Withdraw")}
        </Link>
      </div>

      {requests.length > 0 && (
        <section className={cardClass}>
          <h2 className="font-display text-base font-bold text-white">{t("Your requests")}</h2>
          <ul className="mt-2 divide-y divide-obsidian-800">
            {requests.map((r) => (
              <li key={r._id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {t(r.kind)} {formatBDT(r.amount)}
                  </p>
                  <p className="text-xs text-slate-500">{formatDhakaDate(r.createdAt)}</p>
                </div>
                <span className="rounded-full bg-obsidian-700 px-3 py-1 text-xs font-semibold capitalize">
                  {t(r.status)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={cardClass}>
        <h2 className="font-display text-base font-bold text-white">{t("Balance history")}</h2>
        {ledger.length === 0 && <p className="py-4 text-sm text-slate-400">{t("No transactions yet.")}</p>}
        <ul className="divide-y divide-obsidian-800">
          {ledger.map((item) => (
            <li key={item._id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-semibold capitalize text-white">{t(item.type.replace(/_/g, " "))}</p>
                <p className="text-xs text-slate-500">{formatDhakaDate(item.createdAt)}</p>
              </div>
              <span
                className={`font-mono font-bold ${item.direction === "credit" ? "text-emerald-400" : "text-rose-400"}`}
              >
                {item.direction === "credit" ? "+" : "-"}
                {formatBDT(item.amount)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

"use client";

import { t } from "@/lib/i18n";
import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { cardClass, CopyButton, inputClass, PageTitle, primaryButton, SignInGate } from "@/components/ui";

const METHODS = [
  { id: "manual_bkash", label: "bKash", number: process.env.NEXT_PUBLIC_BKASH_NUMBER },
  { id: "manual_nagad", label: "Nagad", number: process.env.NEXT_PUBLIC_NAGAD_NUMBER },
  { id: "sslcommerz", label: "Online pay", number: undefined },
];

export default function AddMoneyPage() {
  return (
    <SignInGate>
      <AddMoney />
    </SignInGate>
  );
}

function AddMoney() {
  const queryClient = useQueryClient();
  const [method, setMethod] = useState(METHODS[0]);
  const [amount, setAmount] = useState("200");
  const [trxId, setTrxId] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const online = method.id === "sslcommerz";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (online) {
        const { url } = await apiFetch<{ url: string }>("/payments/sslcommerz/init", {
          method: "POST",
          body: JSON.stringify({ amount: Number(amount) }),
        });
        window.location.assign(url);
        return;
      }
      await apiFetch("/wallet/deposit-request", {
        method: "POST",
        body: JSON.stringify({
          amount: Number(amount),
          provider: method.id,
          gatewayTransactionId: trxId,
          senderPhone: phone || undefined,
        }),
      });
      setTrxId("");
      setMessage({ ok: true, text: "Request sent. Balance is added after admin checks your TrxID." });
      queryClient.invalidateQueries({ queryKey: ["my-payments"] });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Request failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-5">
      <PageTitle title={t("Add Money")} back="/wallet" />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={t("Payment method")}>
          {METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={method.id === m.id}
              onClick={() => {
                setMethod(m);
                setMessage(null);
              }}
              className={`min-h-14 rounded-xl border text-sm font-bold ${
                method.id === m.id ? "border-ember-500 bg-ember-500/15 text-ember-300" : "border-obsidian-700 text-slate-300"
              }`}
            >
              {t(m.label)}
            </button>
          ))}
        </div>

        <div className={`${cardClass} space-y-3`}>
          <label className="block text-sm font-semibold text-slate-300" htmlFor="amount">
            {t("Amount (৳)")}
          </label>
          <input
            id="amount"
            type="number"
            inputMode="numeric"
            min={20}
            max={50000}
            step={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={`${inputClass} font-mono text-2xl font-bold`}
          />
          <div className="grid grid-cols-4 gap-2">
            {["50", "100", "200", "500"].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setAmount(v)}
                className={`min-h-11 rounded-lg text-sm font-bold ${amount === v ? "bg-ember-500 text-white" : "bg-obsidian-800 text-slate-300"}`}
              >
                ৳{v}
              </button>
            ))}
          </div>
        </div>

        {!online && (
          <div className={`${cardClass} space-y-3`}>
            {method.number ? (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-400">{t("1. Send Money to this")}{" "}{t(method.label)}{" "}{t("number")}</p>
                  <p className="font-mono text-xl font-bold text-white">{method.number}</p>
                </div>
                <CopyButton value={method.number} label={`${t(method.label)} ${t("number")}`} />
              </div>
            ) : (
              <p className="text-sm text-amber-300">
                {t("1. Ask Support for the")}{" "}{t(method.label)}{" "}{t("number, then Send Money to it.")}
              </p>
            )}
            <p className="text-sm text-slate-400">{t("2. Enter the Transaction ID from your")}{" "}{t(method.label)}{" "}{t("message.")}</p>
            <input
              required
              minLength={4}
              placeholder={t("Transaction ID (TrxID)")}
              aria-label={t("Transaction ID")}
              autoCapitalize="characters"
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              className={`${inputClass} font-mono uppercase`}
            />
            <input
              type="tel"
              inputMode="tel"
              minLength={6}
              placeholder={t("Your number (01XXXXXXXXX)")}
              aria-label={t("Sender phone")}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
        )}

        {message && (
          <p role="status" className={`text-sm ${message.ok ? "text-emerald-300" : "text-rose-300"}`}>
            {message.text}
          </p>
        )}
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? t("Please wait…") : online ? `${t("Pay")} ৳${amount || 0} ${t("now")}` : t("Submit request")}
        </button>
      </form>
    </div>
  );
}

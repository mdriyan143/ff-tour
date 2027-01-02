"use client";

import { t } from "@/lib/i18n";
import React from "react";

export default function HelpPage() {
  const faqs = [
    {
      q: "How do I book a slot?",
      a: "Pick a match and tap Join. Sign in and register. A free match gives you a slot right away. For a paid match the entry fee is taken from your wallet and you get a slot.",
    },
    {
      q: "When do I get the Room ID and password?",
      a: "Usually 15 minutes before the match starts, after the admin publishes them. If you have booked, you will see them next to the match's Join button and on the My Matches page.",
    },
    {
      q: "How do I add and withdraw money with bKash / Nagad?",
      a: "In Wallet → Add Money, Send Money and submit the Transaction ID (TrxID). Your balance is added after the admin checks it. To withdraw, go to Wallet → Withdraw and give your bKash, Nagad or Rocket number.",
    },
    {
      q: "What if a match is cancelled?",
      a: "If the organizer cancels the match, the full entry fee goes back to your wallet. To cancel your own booking, contact support.",
    },
  ];



  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-white">
        {t("Help, Rules & FAQ")}
      </h1>
      <div className="mt-8 space-y-4">
        {faqs.map((f) => (
          <div
            key={f.q}
            className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6"
          >
            <h2 className="font-display text-lg font-bold text-white">{t(f.q)}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{t(f.a)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

import React from "react";

export default function HelpPage() {
  const faqs = [
    {
      q: "How does slot booking work?",
      a: "When you register for a free match or pay with your wallet, an atomic database lock assigns your unique slot immediately. For gateway payments, your slot is temporarily reserved for 10 minutes until payment is verified.",
    },
    {
      q: "When do I receive the Custom Room ID and Password?",
      a: "Room credentials are published by the tournament admin and automatically unlocked in your Player Dashboard only at the configured release time (typically 15 minutes before match start).",
    },
    {
      q: "How do bKash / Nagad deposits and withdrawals work?",
      a: "Submit your TrxID in the Wallet tab of your dashboard. Our Finance Admin verifies the reference and credits your wallet ledger. Withdrawals to bKash, Nagad, or Rocket are processed from your available balance.",
    },
    {
      q: "What happens if a match is cancelled?",
      a: "If an organizer cancels a match or you cancel before the allowed deadline, 100% of your paid entry fee is automatically refunded to your wallet ledger.",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-white">
        Help, Rules &amp; FAQ
      </h1>
      <div className="mt-8 space-y-4">
        {faqs.map((f) => (
          <div
            key={f.q}
            className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6"
          >
            <h2 className="font-display text-lg font-bold text-white">{f.q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

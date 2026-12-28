import React from "react";

export default function HelpPage() {
  const faqs = [
    {
      q: "কিভাবে স্লট বুক করবো?",
      a: "ম্যাচ বেছে নিয়ে Join চাপুন। লগইন করে রেজিস্টার করুন। ফ্রি ম্যাচ হলে সাথে সাথে স্লট পাবেন। পেইড ম্যাচ হলে ওয়ালেট থেকে এন্ট্রি ফি কেটে স্লট দেওয়া হবে।",
    },
    {
      q: "রুম আইডি ও পাসওয়ার্ড কখন পাবো?",
      a: "সাধারণত ম্যাচ শুরুর ১৫ মিনিট আগে, অ্যাডমিন পাবলিশ করার পর। বুক করা থাকলে ম্যাচের Join বাটনের সাথে এবং My Matches পেজে দেখতে পাবেন।",
    },
    {
      q: "বিকাশ / নগদ দিয়ে টাকা যোগ ও উত্তোলন কিভাবে করবো?",
      a: "Wallet → Add Money থেকে Send Money করে Transaction ID (TrxID) জমা দিন। অ্যাডমিন যাচাই করলে ব্যালেন্স যোগ হবে। টাকা তুলতে Wallet → Withdraw থেকে বিকাশ, নগদ বা রকেট নম্বর দিন।",
    },
    {
      q: "ম্যাচ বাতিল হলে কী হবে?",
      a: "আয়োজক ম্যাচ বাতিল করলে, অথবা আপনি নির্ধারিত সময়ের আগে বাতিল করলে, পুরো এন্ট্রি ফি আপনার ওয়ালেটে ফেরত যাবে।",
    },
  ];


  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-white">
        সাহায্য, নিয়ম ও প্রশ্নোত্তর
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

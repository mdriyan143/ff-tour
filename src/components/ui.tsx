"use client";

import { t } from "@/lib/i18n";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Check, Copy, Send } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { alertError, formatDhakaDate } from "@/lib/api";

export const inputClass =
  "w-full min-h-12 rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 text-base text-white placeholder:text-slate-500";
export const cardClass = "rounded-2xl border border-obsidian-800 bg-obsidian-900 p-4 sm:p-5";
export const primaryButton =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-ember-500 px-4 text-base font-bold text-white active:bg-ember-600 disabled:opacity-50";

/** Current time, updated every second. 0 until mounted, so server and client render the same. */
export function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function timeLeft(target: string, now: number) {
  const s = Math.max(0, Math.floor((new Date(target).getTime() - now) / 1000));
  const d = Math.floor(s / 86400);
  const clock = [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return d > 0 ? `${d}d ${clock}` : clock;
}

export function Countdown({ target, label, done }: { target: string; label: string; done: string }) {
  const now = useNow();
  if (!now) return null;
  const over = new Date(target).getTime() <= now;
  return (
    <div className="flex items-center justify-between rounded-xl bg-obsidian-950 px-4 py-3">
      <span className="text-sm text-slate-400">{over ? done : label}</span>
      {!over && (
        <span className="font-mono text-xl font-bold tabular-nums text-ember-400">{timeLeft(target, now)}</span>
      )}
    </div>
  );
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`${t("Copy")} ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          window.prompt(`${t("Copy")} ${label}`, value);
        }
      }}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-obsidian-700 text-slate-200"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}

export function PageTitle({ title, back }: { title: string; back?: string }) {
  return (
    <div className="flex items-center gap-3">
      {back && (
        <Link
          href={back}
          aria-label={t("Back")}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-obsidian-800 bg-obsidian-900"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
      )}
      <h1 className="font-display text-2xl font-bold text-white">{title}</h1>
    </div>
  );
}

export function SignInGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();
  if (isLoading) return <div className="m-4 h-40 animate-pulse rounded-2xl bg-obsidian-900" />;
  if (!user) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <p className="mb-4 text-slate-300">{t("Sign in to continue.")}</p>
        <Link href={`/login?redirect=${pathname}`} className={primaryButton}>
          {t("Sign In")}
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

export interface ChatMessage {
  senderRole: "player" | "staff";
  message: string;
  createdAt: string;
}

export function Chat({
  messages,
  me,
  onSend,
  empty,
}: {
  messages: ChatMessage[];
  me: ChatMessage["senderRole"];
  onSend: (text: string) => Promise<unknown>;
  empty: string;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await onSend(text.trim());
      setText("");
    } catch (err) {
      alertError(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-obsidian-800 bg-obsidian-900">
      <div ref={list} className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.length === 0 && <p className="py-10 text-center text-sm text-slate-400">{empty}</p>}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.senderRole === me ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 ${
                m.senderRole === me ? "bg-ember-600 text-white" : "bg-obsidian-700 text-slate-100"
              }`}
            >
              <p className="whitespace-pre-wrap break-words text-sm">{m.message}</p>
              <p className="mt-1 text-[10px] opacity-70">{formatDhakaDate(m.createdAt)}</p>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-obsidian-800 p-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          placeholder={t("Write a message")}
          aria-label={t("Message")}
          className={inputClass}
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label={t("Send")}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ember-500 text-white disabled:opacity-40"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}

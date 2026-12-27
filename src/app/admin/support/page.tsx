"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash2 } from "lucide-react";
import { alertError, apiFetch, formatDhakaDate } from "@/lib/api";
import { Chat, type ChatMessage } from "@/components/ui";

interface Conversation {
  userId: string;
  username: string;
  email: string;
  lastMessage: string;
  lastAt: string;
  needsReply: boolean;
}

export default function AdminSupportPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<Conversation | null>(null);

  const { data: inbox = [], error } = useQuery({
    queryKey: ["support-inbox"],
    queryFn: () => apiFetch<Conversation[]>("/support/inbox"),
    refetchInterval: 8000,
  });
  const { data: messages = [] } = useQuery({
    queryKey: ["support-inbox", open?.userId],
    queryFn: () => apiFetch<ChatMessage[]>(`/support/inbox/${open!.userId}`),
    enabled: Boolean(open),
    refetchInterval: 5000,
  });

  const remove = async () => {
    if (!open || !window.confirm(`Delete all support messages of ${open.username}? This cannot be undone.`)) return;
    try {
      await apiFetch(`/support/inbox/${open.userId}`, { method: "DELETE" });
      queryClient.removeQueries({ queryKey: ["support-inbox", open.userId] });
      setOpen(null);
      queryClient.invalidateQueries({ queryKey: ["support-inbox"] });
    } catch (err) {
      alertError(err);
    }
  };

  return (
    <div className="flex h-[calc(100dvh-7rem)] gap-4">
      <div className={`w-full flex-col overflow-y-auto lg:flex lg:w-80 ${open ? "hidden" : "flex"}`}>
        <h1 className="mb-3 font-display text-2xl font-bold text-white">Support Inbox</h1>
        {error && <p className="text-sm text-rose-300">{error.message}</p>}
        {inbox.length === 0 && !error && <p className="text-sm text-slate-400">No messages yet.</p>}
        <div className="space-y-2">
          {inbox.map((c) => (
            <button
              key={c.userId}
              onClick={() => setOpen(c)}
              className={`w-full rounded-xl border p-3 text-left ${
                open?.userId === c.userId ? "border-tactical-500 bg-tactical-500/10" : "border-obsidian-800 bg-obsidian-900"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="truncate font-bold text-white">{c.username}</span>
                {c.needsReply && (
                  <span className="shrink-0 rounded-full bg-ember-500 px-2 py-0.5 text-[11px] font-bold">New</span>
                )}
              </span>
              <span className="mt-1 block truncate text-sm text-slate-400">{c.lastMessage}</span>
              <span className="block text-[11px] text-slate-500">{formatDhakaDate(c.lastAt)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={`min-w-0 flex-1 flex-col gap-3 ${open ? "flex" : "hidden lg:flex"}`}>
        {open ? (
          <>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setOpen(null)}
                aria-label="Back to inbox"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-obsidian-700 lg:hidden"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">{open.username}</p>
                <p className="truncate text-xs text-slate-400">{open.email}</p>
              </div>
              <button
                onClick={remove}
                className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-rose-500/40 px-3 text-sm font-semibold text-rose-300"
              >
                <Trash2 className="h-4 w-4" /> Delete history
              </button>
            </div>
            <Chat
              key={open.userId}
              messages={messages}
              me="staff"
              empty="No messages."
              onSend={async (message) => {
                await apiFetch(`/support/inbox/${open.userId}`, {
                  method: "POST",
                  body: JSON.stringify({ message }),
                });
                await queryClient.invalidateQueries({ queryKey: ["support-inbox"] });
              }}
            />
          </>
        ) : (
          <p className="m-auto text-sm text-slate-400">Choose a player to read and reply.</p>
        )}
      </div>
    </div>
  );
}

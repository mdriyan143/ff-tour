"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  KeyRound,
  Wallet,
  Users,
  Bell,
  MessageSquare,
  User,
  Calendar,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { alertError, apiFetch, ApiError, formatBDT, formatDhakaDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface DashboardData {
  profile: {
    inGameName: string;
    freeFireUid: string;
    fullName?: string;
    phone?: string;
    stats: {
      matchesPlayed: number;
      wins: number;
      totalKills: number;
      totalPoints: number;
      totalPrizeWon: number;
    };
  };
  wallet: {
    availableBalance: number;
    lockedBalance: number;
    totalDeposited: number;
    totalWithdrawn: number;
    totalPrizeWon: number;
  };
  registrations: {
    _id: string;
    registrationCode: string;
    status: string;
    slotNumber?: number;
    lobbyId?: { name: string };
    tournamentId?: { title: string; slug: string; gameModeCode: string };
    matchId?: { _id: string; title: string; scheduledAt: string; status: string; credentialReleaseTime: string };
  }[];
}

const TABS = ["matches", "wallet", "teams", "notifications", "support"] as const;

export default function PlayerDashboardPage() {
  return (
    <Suspense fallback={null}>
      <PlayerDashboard />
    </Suspense>
  );
}

function PlayerDashboard() {
  const requestedTab = useSearchParams().get("tab");
  const { user, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<
    "matches" | "wallet" | "teams" | "notifications" | "support"
  >("matches");

  // Follow links such as /dashboard?tab=wallet
  useEffect(() => {
    setTab(TABS.find((t) => t === requestedTab) ?? "matches");
  }, [requestedTab]);

  const [walletMsg, setWalletMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Result shown when SSLCommerz sends the player back
  const paymentResult = useSearchParams().get("payment");
  useEffect(() => {
    const messages: Record<string, { type: "success" | "error"; text: string }> = {
      success: { type: "success", text: "Payment successful. Your balance has been added." },
      review: { type: "success", text: "Payment received and waiting for verification." },
      failed: { type: "error", text: "Payment failed. No balance was added." },
      cancelled: { type: "error", text: "Payment cancelled." },
    };
    if (paymentResult && messages[paymentResult]) setWalletMsg(messages[paymentResult]);
  }, [paymentResult]);

  // Room credential modal/inline state
  const [roomSecrets, setRoomSecrets] = useState<
    Record<string, { roomId?: string; roomPassword?: string; error?: string }>
  >({});

  // Deposit & Withdrawal form states
  const [depAmount, setDepAmount] = useState("200");
  const [depProvider, setDepProvider] = useState("manual_bkash");
  const [depTrxId, setDepTrxId] = useState("");
  const [depPhone, setDepPhone] = useState("");

  const [wdAmount, setWdAmount] = useState("100");
  const [wdMethod, setWdMethod] = useState("bkash");
  const [wdAccount, setWdAccount] = useState("");

  // Team creation state
  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");

  // Support ticket state
  const [tktSubject, setTktSubject] = useState("");
  const [tktMsg, setTktMsg] = useState("");

  const { data: dash, isLoading } = useQuery({
    queryKey: ["player-dashboard"],
    queryFn: () => apiFetch<DashboardData>("/users/dashboard"),
    enabled: Boolean(user),
  });

  const { data: ledger = [] } = useQuery({
    queryKey: ["wallet-ledger"],
    queryFn: () =>
      apiFetch<
        {
          _id: string;
          type: string;
          direction: "credit" | "debit";
          amount: number;
          balanceAfter: number;
          description: string;
          createdAt: string;
        }[]
      >("/wallet/ledger"),
    enabled: Boolean(user && tab === "wallet"),
  });

  const { data: teams = [] } = useQuery({
    queryKey: ["my-teams"],
    queryFn: () =>
      apiFetch<
        {
          _id: string;
          name: string;
          tag: string;
          inviteCode: string;
          members: { _id: string; inGameName: string; freeFireUid: string; role: string }[];
        }[]
      >("/teams/my"),
    enabled: Boolean(user && tab === "teams"),
  });

  const { data: notifications } = useQuery({
    queryKey: ["my-notifications"],
    queryFn: () =>
      apiFetch<{
        items: { _id: string; title: string; message: string; isRead: boolean; createdAt: string }[];
        unreadCount: number;
      }>("/notifications"),
    enabled: Boolean(user),
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["my-tickets"],
    queryFn: () =>
      apiFetch<
        { _id: string; ticketCode: string; subject: string; status: string; createdAt: string }[]
      >("/support/my"),
    enabled: Boolean(user && tab === "support"),
  });

  const unread = notifications?.unreadCount ?? 0;
  useEffect(() => {
    if (tab !== "notifications" || unread === 0) return;
    apiFetch("/notifications/read-all", { method: "POST" })
      .then(() => queryClient.invalidateQueries({ queryKey: ["my-notifications"] }))
      .catch(() => {});
  }, [tab, unread, queryClient]);

  if (authLoading || isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-obsidian-900" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-white">
          Sign in to access your Player Dashboard
        </h1>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-xl bg-ember-500 px-6 py-3 text-sm font-bold text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const fetchRoomCredentials = async (matchId: string) => {
    try {
      const creds = await apiFetch<{ roomId: string; roomPassword: string }>(
        `/room-details/${matchId}`
      );
      setRoomSecrets((prev) => ({
        ...prev,
        [matchId]: { roomId: creds.roomId, roomPassword: creds.roomPassword },
      }));
    } catch (err) {
      setRoomSecrets((prev) => ({
        ...prev,
        [matchId]: {
          error: err instanceof ApiError ? err.message : "Room details unavailable",
        },
      }));
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalletMsg(null);
    try {
      if (depProvider === "sslcommerz") {
        const { url } = await apiFetch<{ url: string }>("/payments/sslcommerz/init", {
          method: "POST",
          body: JSON.stringify({ amount: Number(depAmount) }),
        });
        window.location.assign(url);
        return;
      }
      await apiFetch("/wallet/deposit-request", {
        method: "POST",
        body: JSON.stringify({
          amount: Number(depAmount),
          provider: depProvider,
          gatewayTransactionId: depTrxId,
          senderPhone: depPhone,
        }),
      });
      setWalletMsg({
        type: "success",
        text: "Deposit request submitted! Finance admin will verify your transaction reference shortly.",
      });
      setDepTrxId("");
      queryClient.invalidateQueries({ queryKey: ["player-dashboard"] });
    } catch (err) {
      setWalletMsg({
        type: "error",
        text: err instanceof ApiError ? err.message : "Deposit failed",
      });
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalletMsg(null);
    try {
      await apiFetch("/withdrawals", {
        method: "POST",
        body: JSON.stringify({
          amount: Number(wdAmount),
          method: wdMethod,
          accountNumber: wdAccount,
        }),
      });
      setWalletMsg({
        type: "success",
        text: "Withdrawal request submitted and balance locked.",
      });
      queryClient.invalidateQueries({ queryKey: ["player-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["wallet-ledger"] });
    } catch (err) {
      setWalletMsg({
        type: "error",
        text: err instanceof ApiError ? err.message : "Withdrawal failed",
      });
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/teams", {
        method: "POST",
        body: JSON.stringify({ name: teamName, tag: teamTag, maxSize: 6 }),
      });
    } catch (err) {
      return alertError(err);
    }
    setTeamName("");
    setTeamTag("");
    queryClient.invalidateQueries({ queryKey: ["my-teams"] });
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/support", {
        method: "POST",
        body: JSON.stringify({
          category: "other",
          subject: tktSubject,
          message: tktMsg,
        }),
      });
    } catch (err) {
      return alertError(err);
    }
    setTktSubject("");
    setTktMsg("");
    queryClient.invalidateQueries({ queryKey: ["my-tickets"] });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Player Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-obsidian-800 bg-obsidian-900 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-ember-500/15 text-ember-400">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              {dash?.profile?.inGameName || user.username}
            </h1>
            <p className="font-mono text-xs text-slate-400">
              FF UID: {dash?.profile?.freeFireUid || "N/A"} • Referral:{" "}
              <span className="text-tactical-400">{user.referralCode}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-obsidian-800 bg-obsidian-950 px-4 py-2.5">
            <p className="text-[11px] text-slate-400">Available Balance</p>
            <p className="font-mono text-lg font-bold text-emerald-400">
              {formatBDT(dash?.wallet?.availableBalance || 0)}
            </p>
          </div>
          <div className="rounded-xl border border-obsidian-800 bg-obsidian-950 px-4 py-2.5">
            <p className="text-[11px] text-slate-400">Total Prize Won</p>
            <p className="font-mono text-lg font-bold text-amber-400">
              {formatBDT(dash?.wallet?.totalPrizeWon || 0)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-obsidian-800 pb-3">
        {[
          { id: "matches", label: "My Matches & Room ID", icon: Calendar },
          { id: "wallet", label: "Wallet & Ledger", icon: Wallet },
          { id: "teams", label: "Teams & Squads", icon: Users },
          {
            id: "notifications",
            label: `Notifications (${notifications?.unreadCount || 0})`,
            icon: Bell,
          },
          { id: "support", label: "Support Tickets", icon: MessageSquare },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === item.id
                  ? "bg-ember-500 text-white"
                  : "bg-obsidian-900 text-slate-300 hover:bg-obsidian-850"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "matches" && (
        <div className="space-y-4">
          {dash?.registrations.length === 0 ? (
            <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-8 text-center text-sm text-slate-400">
              You haven&apos;t registered for any matches yet.{" "}
              <Link href="/tournaments" className="text-ember-400 underline">
                Browse tournaments
              </Link>
            </div>
          ) : (
            dash?.registrations.map((reg) => {
              const mId = reg.matchId?._id || "";
              const secret = roomSecrets[mId];
              return (
                <div
                  key={reg._id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-obsidian-800 bg-obsidian-900 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-ember-400">
                        {reg.registrationCode}
                      </span>
                      <span className="rounded bg-obsidian-800 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-200">
                        {reg.status.replace(/_/g, " ")}
                      </span>
                      {reg.slotNumber && (
                        <span className="rounded bg-tactical-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-tactical-300">
                          {reg.lobbyId?.name || "Lobby"} • Slot #{reg.slotNumber}
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/tournaments/${reg.tournamentId?.slug || ""}`}
                      className="mt-1.5 block font-display text-lg font-bold text-white hover:text-ember-400"
                    >
                      {reg.matchId?.title || reg.tournamentId?.title}
                    </Link>
                    {reg.matchId?.scheduledAt && (
                      <p className="mt-1 text-xs text-slate-400">
                        Starts: {formatDhakaDate(reg.matchId.scheduledAt)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    {mId && (
                      <button
                        onClick={() => fetchRoomCredentials(mId)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-tactical-500/40 bg-tactical-500/10 px-3.5 py-2 text-xs font-semibold text-tactical-300 hover:bg-tactical-500/20"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Reveal Room ID &amp; Password
                      </button>
                    )}
                    {secret?.roomId && (
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-mono text-xs text-emerald-200">
                        ID: <strong>{secret.roomId}</strong> | Pass:{" "}
                        <strong>{secret.roomPassword}</strong>
                      </div>
                    )}
                    {secret?.error && (
                      <p className="text-xs text-amber-400">{secret.error}</p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "wallet" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6">
            {walletMsg && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                  walletMsg.type === "success"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                }`}
              >
                {walletMsg.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{walletMsg.text}</span>
              </div>
            )}

            <form
              onSubmit={handleDeposit}
              className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-white">
                Deposit BDT
              </h3>
              <select
                value={depProvider}
                onChange={(e) => setDepProvider(e.target.value)}
                className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
              >
                <option value="manual_bkash">bKash Send Money / Payment</option>
                <option value="manual_nagad">Nagad Send Money</option>
                <option value="sslcommerz">SSLCommerz Online</option>
              </select>
              <input
                type="number"
                min={20}
                required
                placeholder="Amount (BDT)"
                value={depAmount}
                onChange={(e) => setDepAmount(e.target.value)}
                className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
              />
              {depProvider !== "sslcommerz" && (
                <>
                  <input
                    type="text"
                    required
                    placeholder="Transaction ID (TrxID)"
                    value={depTrxId}
                    onChange={(e) => setDepTrxId(e.target.value)}
                    className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 font-mono text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Sender Phone (01XXXXXXXXX)"
                    value={depPhone}
                    onChange={(e) => setDepPhone(e.target.value)}
                    className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
                  />
                </>
              )}
              <button
                type="submit"
                className="w-full rounded-lg bg-ember-500 py-2.5 text-xs font-bold text-white hover:bg-ember-600"
              >
                {depProvider === "sslcommerz" ? "Pay Now" : "Submit Deposit Request"}
              </button>
            </form>

            <form
              onSubmit={handleWithdraw}
              className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-white">
                Request Withdrawal
              </h3>
              <select
                value={wdMethod}
                onChange={(e) => setWdMethod(e.target.value)}
                className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
              >
                <option value="bkash">bKash Personal</option>
                <option value="nagad">Nagad Personal</option>
                <option value="rocket">Rocket</option>
              </select>
              <input
                type="number"
                min={50}
                required
                placeholder="Amount (min BDT 50)"
                value={wdAmount}
                onChange={(e) => setWdAmount(e.target.value)}
                className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Account Number (01XXXXXXXXX)"
                value={wdAccount}
                onChange={(e) => setWdAccount(e.target.value)}
                className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 font-mono text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-tactical-600 py-2.5 text-xs font-bold text-white hover:bg-tactical-500"
              >
                Request Payout
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5 lg:col-span-2">
            <h3 className="font-display text-base font-bold text-white">
              Immutable Wallet Ledger
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-obsidian-800 text-slate-400">
                    <th className="py-2">Date</th>
                    <th className="py-2">Type</th>
                    <th className="py-2">Description</th>
                    <th className="py-2 text-right">Amount</th>
                    <th className="py-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-obsidian-800/60">
                  {ledger.map((item) => (
                    <tr key={item._id} className="text-slate-200">
                      <td className="py-2.5 text-slate-400">
                        {formatDhakaDate(item.createdAt)}
                      </td>
                      <td className="py-2.5 capitalize">
                        {item.type.replace(/_/g, " ")}
                      </td>
                      <td className="py-2.5">{item.description}</td>
                      <td
                        className={`py-2.5 text-right font-mono font-bold ${
                          item.direction === "credit"
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {item.direction === "credit" ? "+" : "-"}
                        {formatBDT(item.amount)}
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-300">
                        {formatBDT(item.balanceAfter)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "teams" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateTeam}
            className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5 space-y-3"
          >
            <h3 className="font-display text-base font-bold text-white">
              Create Squad / Duo Team
            </h3>
            <input
              type="text"
              required
              placeholder="Team Name (e.g. Dhaka Knights)"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              maxLength={6}
              placeholder="Tag (e.g. DHK)"
              value={teamTag}
              onChange={(e) => setTeamTag(e.target.value)}
              className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs uppercase text-white"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-ember-500 py-2.5 text-xs font-bold text-white"
            >
              Create Team
            </button>
          </form>

          <div className="space-y-4 lg:col-span-2">
            {teams.map((t) => (
              <div
                key={t._id}
                className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-lg font-bold text-white">
                    [{t.tag}] {t.name}
                  </h4>
                  <span className="rounded bg-obsidian-800 px-2.5 py-1 font-mono text-xs text-tactical-400">
                    Invite: {t.inviteCode}
                  </span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {t.members.map((m) => (
                    <div
                      key={m._id}
                      className="rounded-lg border border-obsidian-800 bg-obsidian-950 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-white">{m.inGameName}</span>
                      <span className="ml-2 font-mono text-slate-400">
                        {m.freeFireUid}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "notifications" && (
        <div className="space-y-3">
          {notifications?.items.map((n) => (
            <div
              key={n._id}
              className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">{n.title}</h4>
                <span className="text-[11px] text-slate-500">
                  {formatDhakaDate(n.createdAt)}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">{n.message}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "support" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateTicket}
            className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5 space-y-3"
          >
            <h3 className="font-display text-base font-bold text-white">
              Open Support Ticket
            </h3>
            <input
              type="text"
              required
              placeholder="Subject"
              value={tktSubject}
              onChange={(e) => setTktSubject(e.target.value)}
              className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
            <textarea
              required
              rows={4}
              placeholder="Describe your issue or result dispute..."
              value={tktMsg}
              onChange={(e) => setTktMsg(e.target.value)}
              className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-ember-500 py-2.5 text-xs font-bold text-white"
            >
              Submit Ticket
            </button>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {tickets.map((t) => (
              <div
                key={t._id}
                className="flex items-center justify-between rounded-xl border border-obsidian-800 bg-obsidian-900 p-4"
              >
                <div>
                  <span className="font-mono text-xs text-ember-400">
                    {t.ticketCode}
                  </span>
                  <p className="text-sm font-semibold text-white">{t.subject}</p>
                </div>
                <span className="rounded bg-obsidian-800 px-2.5 py-1 text-xs capitalize text-slate-300">
                  {t.status.replace(/_/g, " ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

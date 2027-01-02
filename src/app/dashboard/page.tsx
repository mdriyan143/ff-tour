"use client";

import { t } from "@/lib/i18n";
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  Bell,
  User,
} from "lucide-react";
import { alertError, apiFetch, formatDhakaDate } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface DashboardData {
  profile: { inGameName: string; freeFireUid: string };
}

const TABS = ["teams", "notifications"] as const;

export default function PlayerDashboardPage() {
  return (
    <Suspense fallback={null}>
      <PlayerDashboard />
    </Suspense>
  );
}

function PlayerDashboard() {
  const requestedTab = useSearchParams().get("tab");
  const { user, isAdmin, logout, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>("teams");

  // Old links such as /dashboard?tab=wallet lead to the new pages
  const payment = useSearchParams().get("payment");
  useEffect(() => {
    if (requestedTab === "wallet") router.replace(payment ? `/wallet?payment=${payment}` : "/wallet");
    else if (requestedTab === "matches") router.replace("/matches");
    else if (requestedTab === "support") router.replace("/support");
    else setTab(TABS.find((t) => t === requestedTab) ?? "teams");
  }, [requestedTab, payment, router]);

  // Team creation state
  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");
  const [joinCode, setJoinCode] = useState("");

  const { data: dash, isLoading } = useQuery({
    queryKey: ["player-dashboard"],
    queryFn: () => apiFetch<DashboardData>("/users/dashboard"),
    enabled: Boolean(user),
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
          {t("Sign in to access your Player Dashboard")}
        </h1>
        <Link
          href="/login?redirect=/dashboard"
          className="mt-4 inline-block rounded-xl bg-ember-500 px-6 py-3 text-sm font-bold text-white"
        >
          {t("Sign In")}
        </Link>
      </div>
    );
  }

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

  const handleJoinTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/teams/join/${encodeURIComponent(joinCode.trim())}`, { method: "POST" });
    } catch (err) {
      return alertError(err);
    }
    setJoinCode("");
    queryClient.invalidateQueries({ queryKey: ["my-teams"] });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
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
              {t("FF UID:")}{" "}{dash?.profile?.freeFireUid || "N/A"}{" "}{t("• Referral:")}{" "}
              <span className="text-tactical-400">{user.referralCode}</span>
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          className="min-h-11 rounded-xl border border-rose-500/40 px-4 text-sm font-semibold text-rose-300"
        >
          {t("Sign Out")}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-obsidian-800 pb-3">
        {[
          { id: "teams", label: "Teams & Squads", icon: Users },
          {
            id: "notifications",
            label: `Notifications (${notifications?.unreadCount || 0})`,
            icon: Bell,
          },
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
              {t(item.label)}
            </button>
          );
        })}
      </div>

      {isAdmin && (
        <Link href="/admin" className="flex min-h-12 items-center justify-center rounded-xl border border-tactical-500/40 bg-tactical-500/10 font-bold text-tactical-400">
          {t("Open Admin Panel")}
        </Link>
      )}

      {tab === "teams" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateTeam}
            className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5 space-y-3"
          >
            <h3 className="font-display text-base font-bold text-white">
              {t("Create Squad / Duo Team")}
            </h3>
            <input
              type="text"
              required
              placeholder={t("Team Name (e.g. Dhaka Knights)")}
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              required
              maxLength={6}
              placeholder={t("Tag (e.g. DHK)")}
              value={teamTag}
              onChange={(e) => setTeamTag(e.target.value)}
              className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs uppercase text-white"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-ember-500 py-2.5 text-xs font-bold text-white"
            >
              {t("Create Team")}
            </button>
          </form>

          <form
            onSubmit={handleJoinTeam}
            className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5 space-y-3 lg:col-start-1"
          >
            <h3 className="font-display text-base font-bold text-white">{t("Join a Team")}</h3>
            <input
              type="text"
              required
              placeholder={t("Invite code (e.g. TM-1A2B3C)")}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              className="w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-base uppercase text-white"
            />
            <button type="submit" className="w-full rounded-lg bg-ember-500 py-2.5 text-xs font-bold text-white">
              {t("Join Team")}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {teams.map((team) => (
              <div
                key={team._id}
                className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-5"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-lg font-bold text-white">
                    [{team.tag}] {team.name}
                  </h4>
                  <span className="rounded bg-obsidian-800 px-2.5 py-1 font-mono text-xs text-tactical-400">
                    {t("Invite:")}{" "}{team.inviteCode}
                  </span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {team.members.map((m) => (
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

    </div>
  );
}

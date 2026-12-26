"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { alertError, apiFetch } from "@/lib/api";

interface AdminUserRow {
  _id: string;
  username: string;
  email: string;
  role: string;
  status: string;
  isVerified: boolean;
  profile?: { inGameName: string; freeFireUid: string } | null;
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: users = [] } = useQuery({
    queryKey: ["admin-users", search],
    queryFn: () =>
      apiFetch<AdminUserRow[]>(
        `/admin/users${search ? `?search=${encodeURIComponent(search)}` : ""}`
      ),
  });

  const updateUser = async (id: string, body: Record<string, unknown>) => {
    await apiFetch(`/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }).catch(alertError);
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            User &amp; Role Administration
          </h1>
          <p className="text-xs text-slate-400">
            Search players, verify Free Fire UIDs, and manage staff permissions.
          </p>
        </div>
        <input
          type="text"
          placeholder="Search username or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border border-obsidian-700 bg-obsidian-900 px-3.5 py-2 text-xs text-white"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-obsidian-800 bg-obsidian-900">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-obsidian-800 text-slate-400">
              <th className="px-4 py-3">Username / Email</th>
              <th className="px-4 py-3">Free Fire IGN &amp; UID</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-obsidian-800/60">
            {users.map((u) => (
              <tr key={u._id}>
                <td className="px-4 py-3">
                  <div className="font-semibold text-white">{u.username}</div>
                  <div className="text-slate-400">{u.email}</div>
                </td>
                <td className="px-4 py-3 font-mono">
                  {u.profile
                    ? `${u.profile.inGameName} (${u.profile.freeFireUid})`
                    : "No profile"}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => updateUser(u._id, { role: e.target.value })}
                    className="rounded border border-obsidian-700 bg-obsidian-950 px-2 py-1 text-xs text-white"
                  >
                    <option value="player">Player</option>
                    <option value="moderator">Moderator</option>
                    <option value="finance_admin">Finance Admin</option>
                    <option value="tournament_manager">Tournament Manager</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={u.status}
                    onChange={(e) => updateUser(u._id, { status: e.target.value })}
                    className="rounded border border-obsidian-700 bg-obsidian-950 px-2 py-1 text-xs text-white"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="banned">Banned</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

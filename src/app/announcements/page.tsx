"use client";

import { t } from "@/lib/i18n";
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { apiFetch, formatDhakaDate } from "@/lib/api";

export default function AnnouncementsPage() {
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["announcements-all"],
    queryFn: () =>
      apiFetch<
        {
          _id: string;
          title: string;
          body: string;
          priority: string;
          isPinned: boolean;
          createdAt: string;
        }[]
      >("/announcements?scope=global"),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <Megaphone className="h-7 w-7 text-ember-400" />
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            {t("Announcements & Notices")}
          </h1>
          <p className="text-sm text-slate-400">
            {t("Official updates from E SPORTS Hub tournament administrators.")}
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-4">
        {isLoading ? (
          <div className="h-32 animate-pulse rounded-xl bg-obsidian-900" />
        ) : (
          items.map((a) => (
            <div
              key={a._id}
              className="rounded-xl border border-obsidian-800 bg-obsidian-900 p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-white">
                  {a.title}
                </h2>
                <span className="text-xs text-slate-400">
                  {formatDhakaDate(a.createdAt)}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">
                {a.body}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

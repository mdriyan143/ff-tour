"use client";

import { t } from "@/lib/i18n";
import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Chat, PageTitle, SignInGate, type ChatMessage } from "@/components/ui";

export default function SupportPage() {
  return (
    <SignInGate>
      <SupportChat />
    </SignInGate>
  );
}

function SupportChat() {
  const queryClient = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["support-chat"],
    queryFn: () => apiFetch<ChatMessage[]>("/support/chat"),
    refetchInterval: 5000,
  });

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem-env(safe-area-inset-bottom))] max-w-xl flex-col gap-3 px-3 py-3 md:h-[calc(100dvh-4rem)]">
      <PageTitle title={t("Support")} />
      <Chat
        messages={data}
        me="player"
        empty="Tell us your problem. An admin will reply here."
        onSend={async (message) => {
          const chat = await apiFetch<ChatMessage[]>("/support/chat", {
            method: "POST",
            body: JSON.stringify({ message }),
          });
          queryClient.setQueryData(["support-chat"], chat);
        }}
      />
    </div>
  );
}

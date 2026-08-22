"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { listConversations } from "@/lib/api/conversations";
import { useAuth } from "@/lib/auth/auth-provider";
import { useSocket } from "@/lib/socket/socket-provider";
import type { Conversation, ConversationUpdatedPayload, Message } from "@/lib/types";

export const conversationsKey = ["conversations"] as const;

function byRecency(a: Conversation, b: Conversation) {
  return +new Date(b.updatedAt) - +new Date(a.updatedAt);
}

export function useConversations() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { socket } = useSocket();

  const query = useQuery({
    queryKey: conversationsKey,
    queryFn: () => listConversations(token as string),
    enabled: !!token,
  });

  useEffect(() => {
    if (!socket) return;

    const onMessage = (message: Message) => {
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => {
        if (!prev) return prev;
        const next = prev.map((c) =>
          c._id === message.conversation
            ? {
                ...c,
                lastMessage: { text: message.text, sender: message.sender, createdAt: message.createdAt },
                updatedAt: message.createdAt,
              }
            : c
        );
        return next.sort(byRecency);
      });
    };

    // Fires with the group Conversation object directly (created, renamed,
    // or membership/admin changes) — not wrapped in an envelope.
    const onConversationUpdated = (conversation: ConversationUpdatedPayload) => {
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => {
        if (!prev) return prev;
        const exists = prev.some((c) => c._id === conversation._id);
        const next = exists
          ? prev.map((c) => (c._id === conversation._id ? conversation : c))
          : [conversation, ...prev];
        return next.sort(byRecency);
      });
    };

    socket.on("message:new", onMessage);
    socket.on("conversation:updated", onConversationUpdated);
    return () => {
      socket.off("message:new", onMessage);
      socket.off("conversation:updated", onConversationUpdated);
    };
  }, [socket, queryClient]);

  return query;
}

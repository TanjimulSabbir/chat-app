"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { getMessages } from "@/lib/api/conversations";
import { useAuth } from "@/lib/auth/auth-provider";
import { useSocket } from "@/lib/socket/socket-provider";
import type { Message } from "@/lib/types";

export function messagesKey(conversationId: string) {
  return ["messages", conversationId] as const;
}

export function useMessages(conversationId: string | null) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { socket } = useSocket();

  const query = useQuery({
    queryKey: messagesKey(conversationId ?? ""),
    queryFn: () => getMessages(token as string, conversationId as string),
    enabled: !!token && !!conversationId,
  });

  useEffect(() => {
    if (!socket || !conversationId) return;

    const onMessage = (message: Message) => {
      if (message.conversationId !== conversationId) return;
      queryClient.setQueryData<Message[]>(
        messagesKey(conversationId),
        (prev) => {
          if (!prev) return [message];
          // Reconcile with our own optimistic echo if present.
          const optimisticIdx = prev.findIndex(
            (m) =>
              m.clientId && message.clientId && m.clientId === message.clientId,
          );
          if (optimisticIdx !== -1) {
            const next = [...prev];
            next[optimisticIdx] = message;
            return next;
          }
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        },
      );
    };

    socket.on("message:new", onMessage);
    return () => {
      socket.off("message:new", onMessage);
    };
  }, [socket, conversationId, queryClient]);

  return query;
}

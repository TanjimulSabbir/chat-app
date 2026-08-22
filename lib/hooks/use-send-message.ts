"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { sendMessage } from "@/lib/api/messages";
import { useAuth } from "@/lib/auth/auth-provider";
import { appendSentMessage } from "@/lib/hooks/use-messages";
import { conversationsKey } from "@/lib/hooks/use-conversations";
import { useUiStore } from "@/lib/store/ui-store";
import { playOutgoingSound } from "@/lib/notifications/sound";
import type { Conversation } from "@/lib/types";

/**
 * A locally-owned optimistic bubble. This is intentionally a separate type
 * from `Message` (the wire shape) rather than bolted-on extra fields —
 * the API never returns `clientId`/`status`, so nothing about the send
 * pipeline pretends otherwise.
 */
export interface PendingMessage {
  clientId: string;
  conversationId: string;
  text: string;
  createdAt: string;
  status: "sending" | "failed";
}

function pendingKey(conversationId: string) {
  return ["pending-messages", conversationId] as const;
}

function makeClientId() {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Reactive read of the in-flight/failed bubbles for a conversation. */
export function usePendingMessages(conversationId: string | null) {
  const { data } = useQuery<PendingMessage[]>({
    queryKey: pendingKey(conversationId ?? ""),
    queryFn: () => [],
    initialData: [],
    enabled: !!conversationId,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
  return data ?? [];
}

/**
 * Sends a message with an optimistic bubble that appears instantly. The
 * spec doesn't document a `message:send` ack payload, so confirmation comes
 * from the REST response (the reliable, documented contract) — the socket
 * is still used for receiving other participants' messages in real time,
 * see use-messages.ts.
 */
export function useSendMessage(conversationId: string | null) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  function setPending(updater: (prev: PendingMessage[]) => PendingMessage[]) {
    if (!conversationId) return;
    queryClient.setQueryData<PendingMessage[]>(pendingKey(conversationId), (prev) => updater(prev ?? []));
  }

  const mutation = useMutation({
    mutationFn: async (text: string) => {
      if (!conversationId) throw new Error("No active conversation");
      const clientId = makeClientId();

      setPending((prev) => [
        ...prev,
        { clientId, conversationId, text, createdAt: new Date().toISOString(), status: "sending" },
      ]);

      try {
        const saved = await sendMessage(token as string, { conversationId, text });
        appendSentMessage(queryClient, conversationId, saved);
        setPending((prev) => prev.filter((m) => m.clientId !== clientId));

        // Update the sidebar preview immediately rather than waiting for the
        // socket echo of our own message — keeps the list feeling instant
        // even on a slow or momentarily-lagging connection. The eventual
        // `message:new` echo is deduped by _id, so this never double-applies.
        queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => {
          if (!prev) return prev;
          const next = prev.map((c) =>
            c._id === conversationId
              ? { ...c, lastMessage: { text: saved.text, sender: saved.sender, createdAt: saved.createdAt }, updatedAt: saved.createdAt }
              : c
          );
          return next.sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
        });

        if (!useUiStore.getState().soundMuted) playOutgoingSound();
        return saved;
      } catch (err) {
        setPending((prev) =>
          prev.map((m) => (m.clientId === clientId ? { ...m, status: "failed" } : m))
        );
        throw err;
      }
    },
    onError: () => {
      toast.error("Message failed to send", {
        description: "Check your connection and try again.",
      });
    },
  });

  function retry(clientId: string) {
    const pending = queryClient.getQueryData<PendingMessage[]>(pendingKey(conversationId ?? ""));
    const target = pending?.find((m) => m.clientId === clientId);
    if (!target) return;
    setPending((prev) => prev.filter((m) => m.clientId !== clientId));
    mutation.mutate(target.text);
  }

  function dismiss(clientId: string) {
    setPending((prev) => prev.filter((m) => m.clientId !== clientId));
  }

  return { ...mutation, retry, dismiss };
}

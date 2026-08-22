"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { sendMessage } from "@/lib/api/messages";
import { useAuth } from "@/lib/auth/auth-provider";
import { useSocket } from "@/lib/socket/socket-provider";
import { messagesKey } from "@/lib/hooks/use-messages";
import type { Message } from "@/lib/types";

function makeClientId() {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Sends a message with an optimistic bubble that appears instantly, then
 * reconciles with the server response (and the socket echo, whichever
 * arrives — see use-messages' clientId matching).
 */
export function useSendMessage(conversationId: string | null) {
  const { token, user } = useAuth();
  const { socket } = useSocket();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (text: string) => {
      if (!conversationId || !user) throw new Error("No active conversation");
      const clientId = makeClientId();
      const optimistic: Message = {
        id: clientId,
        conversationId,
        senderId: user._id,
        senderName: user.name,
        text,
        createdAt: new Date().toISOString(),
        status: "sending",
        clientId,
      };

      queryClient.setQueryData<Message[]>(
        messagesKey(conversationId),
        (prev) => [...(prev ?? []), optimistic],
      );

      try {
        // Prefer the socket for real-time send when connected; fall back to REST.
        if (socket?.connected) {
          const ack = await new Promise<Message | undefined>((resolve) => {
            socket.emit(
              "message:send",
              { conversationId, text },
              (response: Message) => resolve(response),
            );
            setTimeout(() => resolve(undefined), 4000);
          });
          if (ack) return { ...ack, clientId };
        }
        const saved = await sendMessage(token as string, {
          conversationId,
          text,
        });
        return { ...saved, clientId };
      } catch (err) {
        queryClient.setQueryData<Message[]>(
          messagesKey(conversationId),
          (prev) =>
            (prev ?? []).map((m) =>
              m.clientId === clientId ? { ...m, status: "failed" } : m,
            ),
        );
        throw err;
      }
    },
    onSuccess: (saved, _text, _ctx) => {
      if (!conversationId) return;
      queryClient.setQueryData<Message[]>(messagesKey(conversationId), (prev) =>
        (prev ?? []).map((m) =>
          m.clientId === saved.clientId ? { ...saved, status: "sent" } : m,
        ),
      );
    },
    onError: () => {
      toast.error("Message failed to send", {
        description: "Check your connection and try again.",
      });
    },
  });
}

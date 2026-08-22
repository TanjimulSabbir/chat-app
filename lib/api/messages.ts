import { apiFetch } from "@/lib/api/client";
import type { Message } from "@/lib/types";

export function sendMessage(token: string, input: { conversationId: string; text: string }) {
  return apiFetch<Message>("/messages", { method: "POST", token, body: input });
}

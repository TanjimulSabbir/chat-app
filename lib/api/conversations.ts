import { apiFetch } from "@/lib/api/client";
import type { Conversation, StartConversation, Message } from "@/lib/types";

export function listConversations(token: string) {
  return apiFetch<StartConversation[]>("/conversations", { token });
}

export function startDirectConversation(token: string, userId: string) {
  return apiFetch<Conversation>("/conversations", { method: "POST", token, body: { userId } });
}

export function createGroup(token: string, input: { name: string; participantIds: string[] }) {
  return apiFetch<Conversation>("/conversations/group", { method: "POST", token, body: input });
}

export function getMessages(token: string, conversationId: string) {
  return apiFetch<Message[]>(`/conversations/${conversationId}/messages`, { token });
}

export function addParticipants(token: string, conversationId: string, userIds: string[]) {
  return apiFetch<Conversation>(`/conversations/${conversationId}/participants`, {
    method: "POST",
    token,
    body: { userIds },
  });
}

export function removeParticipant(token: string, conversationId: string, userId: string) {
  return apiFetch<void>(`/conversations/${conversationId}/participants/${userId}`, {
    method: "DELETE",
    token,
  });
}

export function promoteAdmin(token: string, conversationId: string, userId: string) {
  return apiFetch<Conversation>(`/conversations/${conversationId}/admins`, {
    method: "POST",
    token,
    body: { userId },
  });
}

export function renameGroup(token: string, conversationId: string, name: string) {
  return apiFetch<Conversation>(`/conversations/${conversationId}`, {
    method: "PATCH",
    token,
    body: { name },
  });
}

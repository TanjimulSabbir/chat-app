import { apiFetch } from "@/lib/api/client";
import type {
  Conversation,
  ConversationsListResponse,
  GroupConversation,
  MessagesPageResponse,
  StartConversationResponse,
} from "@/lib/types";

export async function listConversations(token: string): Promise<Conversation[]> {
  const res = await apiFetch<ConversationsListResponse>("/conversations", { token });
  return res.data;
}

export function startDirectConversation(token: string, userId: string) {
  return apiFetch<StartConversationResponse>("/conversations", {
    method: "POST",
    token,
    body: { userId },
  });
}

export function createGroup(token: string, input: { name: string; participantIds: string[] }) {
  return apiFetch<GroupConversation>("/conversations/group", {
    method: "POST",
    token,
    body: input,
  });
}

export function getMessages(
  token: string,
  conversationId: string,
  opts: { limit?: number; before?: string } = {}
) {
  const params = new URLSearchParams();
  if (opts.limit) params.set("limit", String(opts.limit));
  if (opts.before) params.set("before", opts.before);
  const qs = params.toString();
  return apiFetch<MessagesPageResponse>(
    `/conversations/${conversationId}/messages${qs ? `?${qs}` : ""}`,
    { token }
  );
}

export function addParticipants(token: string, conversationId: string, userIds: string[]) {
  return apiFetch<GroupConversation>(`/conversations/${conversationId}/participants`, {
    method: "POST",
    token,
    body: { userIds },
  });
}

export function removeParticipant(token: string, conversationId: string, userId: string) {
  return apiFetch<GroupConversation>(`/conversations/${conversationId}/participants/${userId}`, {
    method: "DELETE",
    token,
  });
}

export function promoteAdmin(token: string, conversationId: string, userId: string) {
  return apiFetch<GroupConversation>(`/conversations/${conversationId}/admins`, {
    method: "POST",
    token,
    body: { userId },
  });
}

export function renameGroup(token: string, conversationId: string, name: string) {
  return apiFetch<GroupConversation>(`/conversations/${conversationId}`, {
    method: "PATCH",
    token,
    body: { name },
  });
}

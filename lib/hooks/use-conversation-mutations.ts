"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  addParticipants,
  createGroup,
  promoteAdmin,
  removeParticipant,
  renameGroup,
  startDirectConversation,
} from "@/lib/api/conversations";
import { useAuth } from "@/lib/auth/auth-provider";
import { conversationsKey } from "@/lib/hooks/use-conversations";
import type { Conversation, GroupConversation } from "@/lib/types";
import { ApiError } from "@/lib/api/client";

function upsertGroup(prev: Conversation[] | undefined, conversation: GroupConversation) {
  const list = prev ?? [];
  const exists = list.some((c) => c._id === conversation._id);
  const next = exists
    ? list.map((c) => (c._id === conversation._id ? conversation : c))
    : [conversation, ...list];
  return next.sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
}

function messageFor(err: unknown, fallback: string) {
  return err instanceof ApiError ? err.message : fallback;
}

/**
 * `POST /conversations` returns a slim `{ _id, participants, createdAt }`
 * shape that's missing what the sidebar needs (`type`, populated
 * `participant`, `updatedAt`) — so rather than guess at those fields, we
 * refetch the authoritative list and just navigate using the new `_id`.
 */
export function useStartDirectConversation() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (userId: string) => startDirectConversation(token as string, userId),
    onSuccess: async (conversation) => {
      await queryClient.invalidateQueries({ queryKey: conversationsKey });
      router.push(`/chat?c=${conversation._id}`);
    },
    onError: (err) => toast.error(messageFor(err, "Couldn't start the conversation")),
  });
}

export function useCreateGroup() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (input: { name: string; participantIds: string[] }) =>
      createGroup(token as string, input),
    onSuccess: (conversation) => {
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
      router.push(`/chat?c=${conversation._id}`);
      toast.success(`"${conversation.name}" created`);
    },
    onError: (err) => toast.error(messageFor(err, "Couldn't create the group")),
  });
}

export function useRenameGroup(conversationId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => renameGroup(token as string, conversationId, name),
    onSuccess: (conversation) => {
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
      toast.success("Group renamed");
    },
    onError: (err) => toast.error(messageFor(err, "Couldn't rename the group")),
  });
}

export function useAddParticipants(conversationId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userIds: string[]) => addParticipants(token as string, conversationId, userIds),
    onSuccess: (conversation) => {
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
      toast.success("Members added");
    },
    onError: (err) => toast.error(messageFor(err, "Couldn't add members")),
  });
}

export function useRemoveParticipant(conversationId: string) {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (userId: string) => removeParticipant(token as string, conversationId, userId),
    onSuccess: (conversation, userId) => {
      if (userId === user?._id) {
        queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) =>
          (prev ?? []).filter((c) => c._id !== conversationId)
        );
        router.push("/chat");
        toast.success("You left the group");
      } else {
        queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
        toast.success("Member removed");
      }
    },
    onError: (err, userId) =>
      toast.error(messageFor(err, userId === user?._id ? "Couldn't leave the group" : "Couldn't remove that member")),
  });
}

export function usePromoteAdmin(conversationId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => promoteAdmin(token as string, conversationId, userId),
    onSuccess: (conversation) => {
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
      toast.success("Member promoted to admin");
    },
    onError: (err) => toast.error(messageFor(err, "Couldn't promote that member")),
  });
}

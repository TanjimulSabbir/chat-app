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
import { markSelfAction } from "@/lib/notifications/self-action-guard";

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
      markSelfAction(conversation._id, "created");
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
      router.push(`/chat?c=${conversation._id}`);
      toast.success(`"${conversation.name}" created`, {
        description: `${conversation.participants.length} members`,
      });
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
      markSelfAction(conversationId, "renamed");
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
      toast.success(`Group renamed to "${conversation.name}"`);
    },
    onError: (err) => toast.error(messageFor(err, "Couldn't rename the group")),
  });
}

export function useAddParticipants(conversationId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    /** `names` mirrors `userIds` positionally so the toast can name who was added. */
    mutationFn: ({ userIds }: { userIds: string[]; names: string[] }) =>
      addParticipants(token as string, conversationId, userIds),
    onSuccess: (conversation, variables) => {
      markSelfAction(conversationId, "members_changed");
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
      const { names } = variables;
      toast.success(
        names.length === 1 ? `${names[0]} added to the group` : `${names.length} members added`
      );
    },
    onError: (err) => toast.error(messageFor(err, "Couldn't add members")),
  });
}

export function useRemoveParticipant(conversationId: string) {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: ({ userId }: { userId: string; name: string }) =>
      removeParticipant(token as string, conversationId, userId),
    onSuccess: (conversation, { userId, name }) => {
      markSelfAction(conversationId, "members_changed");
      if (userId === user?._id) {
        queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) =>
          (prev ?? []).filter((c) => c._id !== conversationId)
        );
        router.push("/chat");
        toast.success("You left the group");
      } else {
        queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
        toast.success(`${name} removed from the group`);
      }
    },
    onError: (err, { userId, name }) =>
      toast.error(
        messageFor(err, userId === user?._id ? "Couldn't leave the group" : `Couldn't remove ${name}`)
      ),
  });
}

export function usePromoteAdmin(conversationId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId }: { userId: string; name: string }) =>
      promoteAdmin(token as string, conversationId, userId),
    onSuccess: (conversation, { name }) => {
      markSelfAction(conversationId, "admins_changed");
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) => upsertGroup(prev, conversation));
      toast.success(`${name} added as admin`);
    },
    onError: (err, { name }) => toast.error(messageFor(err, `Couldn't promote ${name}`)),
  });
}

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
import { StartConversation } from "../types";

function upsert(prev: Conversation[] | undefined, conversation: Conversation) {
  const list = prev ?? [];
  const exists = list.some((c) => c._id === conversation._id);
  const next = exists
    ? list.map((c) => (c._id === conversation._id ? conversation : c))
    : [conversation, ...list];
  return next.sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
}

export function useStartDirectConversation() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (userId: string) =>
      startDirectConversation(token as string, userId),
    onSuccess: (conversation) => {
      queryClient.setQueryData<StartConversation[]>(conversationsKey, (prev) =>
        upsert(prev, conversation),
      );
      router.push(`/chat?c=${conversation._id}`);
    },
    onError: () => toast.error("Couldn't start the conversation"),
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
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) =>
        upsert(prev, conversation),
      );
      router.push(`/chat?c=${conversation._id}`);
      toast.success(`"${conversation.name}" created`);
    },
    onError: () => toast.error("Couldn't create the group"),
  });
}

export function useRenameGroup(conversationId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) =>
      renameGroup(token as string, conversationId, name),
    onSuccess: (conversation) => {
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) =>
        upsert(prev, conversation),
      );
      toast.success("Group renamed");
    },
    onError: () => toast.error("Couldn't rename the group"),
  });
}

export function useAddParticipants(conversationId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userIds: string[]) =>
      addParticipants(token as string, conversationId, userIds),
    onSuccess: (conversation) => {
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) =>
        upsert(prev, conversation),
      );
      toast.success("Members added");
    },
    onError: () => toast.error("Couldn't add members"),
  });
}

export function useRemoveParticipant(conversationId: string) {
  const { token, user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (userId: string) =>
      removeParticipant(token as string, conversationId, userId),
    onSuccess: (_void, userId) => {
      if (userId === user?._id) {
        queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) =>
          (prev ?? []).filter((c) => c._id !== conversationId),
        );
        router.push("/chat");
        toast.success("You left the group");
      } else {
        queryClient.invalidateQueries({ queryKey: conversationsKey });
        toast.success("Member removed");
      }
    },
    onError: () => toast.error("Couldn't remove that member"),
  });
}

export function usePromoteAdmin(conversationId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) =>
      promoteAdmin(token as string, conversationId, userId),
    onSuccess: (conversation) => {
      queryClient.setQueryData<Conversation[]>(conversationsKey, (prev) =>
        upsert(prev, conversation),
      );
      toast.success("Member promoted to admin");
    },
    onError: () => toast.error("Couldn't promote that member"),
  });
}

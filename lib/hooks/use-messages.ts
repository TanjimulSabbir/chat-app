"use client";

import { useInfiniteQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { getMessages } from "@/lib/api/conversations";
import { useAuth } from "@/lib/auth/auth-provider";
import { useSocket } from "@/lib/socket/socket-provider";
import type { Message, MessagesPageResponse } from "@/lib/types";

const PAGE_SIZE = 30;

export function messagesKey(conversationId: string) {
  return ["messages", conversationId] as const;
}

/**
 * Fetches a conversation's history using the documented `before`/`hasMore`
 * cursor. Pages arrive newest-first; `messages` below is flattened back into
 * ascending (oldest → newest) order for rendering, while pagination
 * internals stay in the newest-first shape the API returns.
 */
export function useMessages(conversationId: string | null) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { socket } = useSocket();

  const query = useInfiniteQuery({
    queryKey: messagesKey(conversationId ?? ""),
    queryFn: ({ pageParam }) =>
      getMessages(token as string, conversationId as string, {
        limit: PAGE_SIZE,
        before: pageParam,
      }),
    enabled: !!token && !!conversationId,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore) return undefined;
      const oldest = lastPage.messages[lastPage.messages.length - 1];
      return oldest?._id;
    },
  });

  const messages = useMemo(() => {
    const pages = query.data?.pages ?? [];
    return pages.flatMap((page) => page.messages).reverse();
  }, [query.data]);

  useEffect(() => {
    if (!socket || !conversationId) return;

    const onMessage = (message: Message) => {
      if (message.conversation !== conversationId) return;
      queryClient.setQueryData<InfiniteData<MessagesPageResponse>>(
        messagesKey(conversationId),
        (prev) => {
          if (!prev || prev.pages.length === 0) {
            return {
              pages: [{ messages: [message], hasMore: false }],
              pageParams: [undefined],
            };
          }
          // Newest page is index 0; guard against a duplicate if this is
          // the echo of a message we already appended via the REST reply.
          const [firstPage, ...rest] = prev.pages;
          if (firstPage.messages.some((m) => m._id === message._id)) return prev;
          return {
            ...prev,
            pages: [{ ...firstPage, messages: [message, ...firstPage.messages] }, ...rest],
          };
        }
      );
    };

    socket.on("message:new", onMessage);
    return () => {
      socket.off("message:new", onMessage);
    };
  }, [socket, conversationId, queryClient]);

  return { ...query, messages };
}

/** Appends a message the REST send call returned, deduped by `_id`. */
export function appendSentMessage(
  queryClient: ReturnType<typeof useQueryClient>,
  conversationId: string,
  message: Message
) {
  queryClient.setQueryData<InfiniteData<MessagesPageResponse>>(messagesKey(conversationId), (prev) => {
    if (!prev || prev.pages.length === 0) {
      return { pages: [{ messages: [message], hasMore: false }], pageParams: [undefined] };
    }
    const [firstPage, ...rest] = prev.pages;
    if (firstPage.messages.some((m) => m._id === message._id)) return prev;
    return {
      ...prev,
      pages: [{ ...firstPage, messages: [message, ...firstPage.messages] }, ...rest],
    };
  });
}

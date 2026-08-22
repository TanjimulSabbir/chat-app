"use client";

import { useEffect } from "react";
import { useConversations } from "@/lib/hooks/use-conversations";
import { ChatHeader } from "@/components/chat/chat-header";
import { MessageList } from "@/components/chat/message-list";
import { MessageInput } from "@/components/chat/message-input";
import { ChatEmptyState } from "@/components/chat/empty-state";
import { ChatHeaderSkeleton } from "@/lib/skeletons/chat-header-skeleton";
import { MessageListSkeleton } from "@/lib/skeletons/message-list-skeleton";
import { useUiStore } from "@/lib/store/ui-store";

/**
 * Marks `conversationId` as the currently open conversation for as long as
 * this panel is mounted, and clears its unread badge — both on open and
 * again whenever the tab regains focus while it's already open (so a
 * message that arrived while the tab was backgrounded doesn't leave a
 * stale badge behind).
 */
function useTrackActiveConversation(conversationId: string | null) {
  const setActiveConversation = useUiStore((s) => s.setActiveConversation);
  const clearUnread = useUiStore((s) => s.clearUnread);

  useEffect(() => {
    if (!conversationId) return;
    setActiveConversation(conversationId);
    clearUnread(conversationId);

    const onFocus = () => clearUnread(conversationId);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      setActiveConversation(null);
    };
  }, [conversationId, setActiveConversation, clearUnread]);
}

export function ChatPanel({
  conversationId,
  onCompose,
}: {
  conversationId: string | null;
  onCompose: () => void;
}) {
  const { data: conversations, isLoading, isError } = useConversations();
  useTrackActiveConversation(conversationId);

  if (!conversationId) {
    return <ChatEmptyState onCompose={onCompose} />;
  }

  if (isLoading) {
    return (
      <div className="flex h-full flex-col">
        <ChatHeaderSkeleton />
        <MessageListSkeleton />
      </div>
    );
  }

  const conversation = conversations?.find((c) => c._id === conversationId);

  if (isError || !conversation) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm font-medium">
          {isError ? "Couldn't load your conversations." : "That conversation couldn't be found."}
        </p>
        <p className="max-w-xs text-xs text-muted-foreground">
          {isError
            ? "Check your connection and try again."
            : "It may have been deleted, or you may no longer be a member."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <ChatHeader conversation={conversation} />
      <MessageList conversation={conversation} />
      <MessageInput conversationId={conversation._id} />
    </div>
  );
}

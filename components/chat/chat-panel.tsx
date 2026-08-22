"use client";

import { useConversations } from "@/lib/hooks/use-conversations";
import { ChatHeader } from "@/components/chat/chat-header";
import { MessageList } from "@/components/chat/message-list";
import { MessageInput } from "@/components/chat/message-input";
import { ChatEmptyState } from "@/components/chat/empty-state";
import { ChatHeaderSkeleton } from "@/lib/skeletons/chat-header-skeleton";

export function ChatPanel({
  conversationId,
  onCompose,
}: {
  conversationId: string | null;
  onCompose: () => void;
}) {
  const { data: conversations, isLoading } = useConversations();

  if (!conversationId) {
    return <ChatEmptyState onCompose={onCompose} />;
  }

  const conversation = conversations?.find((c) => c._id === conversationId);

  if (isLoading || !conversation) {
    return (
      <div className="flex h-full flex-col">
        <ChatHeaderSkeleton />
        <div className="flex-1" />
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

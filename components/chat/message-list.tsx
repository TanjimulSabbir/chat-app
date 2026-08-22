"use client";

import { useMemo } from "react";
import { ArrowDown } from "lucide-react";
import { useMessages } from "@/lib/hooks/use-messages";
import { useAuth } from "@/lib/auth/auth-provider";
import { useAutoScroll } from "@/lib/hooks/use-auto-scroll";
import { MessageListSkeleton } from "@/lib/skeletons/message-list-skeleton";
import { MessageBubble } from "@/components/chat/message-bubble";
import { DayDivider } from "@/components/chat/day-divider";
import { formatDayLabel } from "@/lib/utils";
import type { Conversation, Message } from "@/lib/types";

function groupByDay(messages: Message[]) {
  const groups: { label: string; items: Message[] }[] = [];
  for (const message of messages) {
    const label = formatDayLabel(message.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(message);
    else groups.push({ label, items: [message] });
  }
  return groups;
}

export function MessageList({ conversation }: { conversation: Conversation }) {
  const { data, isLoading, isError, refetch } = useMessages(conversation._id);
  const { user } = useAuth();
  const messages = data ?? [];
  const { containerRef, hasNewBelow, scrollToBottom } = useAutoScroll(messages);
  const dayGroups = useMemo(() => groupByDay(messages), [messages]);
  const isGroup = conversation.type === "group";

  if (isLoading) return <MessageListSkeleton />;

  if (isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Couldn't load this conversation's messages.
        </p>
        <button
          onClick={() => refetch()}
          className="rounded-full border border-border px-4 py-1.5 text-xs font-medium hover:bg-surface-2"
        >
          Try again
        </button>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-sm font-medium">Say hello 👋</p>
        <p className="text-xs text-muted-foreground">
          This is the very start of your conversation.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex-1 overflow-hidden">
      <div
        ref={containerRef}
        className="h-full overflow-y-auto scrollbar-thin px-4 py-4 sm:px-6"
      >
        {dayGroups.map((group) => (
          <div key={group.label}>
            <DayDivider label={group.label} />
            <div className="space-y-1.5">
              {group.items.map((message, idx) => {
                const prev = group.items[idx - 1];
                const showSender = !prev || prev.senderId !== message.senderId;
                return (
                  <MessageBubble
                    key={message._id}
                    message={message}
                    isMine={message.senderId === user?._id}
                    showSender={showSender}
                    isGroup={isGroup}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {hasNewBelow && (
        <button
          onClick={() => scrollToBottom()}
          className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-lg animate-fade-up"
        >
          <ArrowDown className="h-3.5 w-3.5" /> New messages
        </button>
      )}
    </div>
  );
}

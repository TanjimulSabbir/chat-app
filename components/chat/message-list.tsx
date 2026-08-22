"use client";

import { useMemo } from "react";
import { ArrowDown, Loader2 } from "lucide-react";
import { useMessages } from "@/lib/hooks/use-messages";
import { useSendMessage, usePendingMessages } from "@/lib/hooks/use-send-message";
import { useAuth } from "@/lib/auth/auth-provider";
import { useAutoScroll } from "@/lib/hooks/use-auto-scroll";
import { MessageListSkeleton } from "@/lib/skeletons/message-list-skeleton";
import { MessageBubble, type BubbleData } from "@/components/chat/message-bubble";
import { DayDivider } from "@/components/chat/day-divider";
import { formatDayLabel } from "@/lib/utils";
import type { Conversation } from "@/lib/types";

function groupByDay(items: BubbleData[]) {
  const groups: { label: string; items: BubbleData[] }[] = [];
  for (const item of items) {
    const label = formatDayLabel(item.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

export function MessageList({ conversation }: { conversation: Conversation }) {
  const { user } = useAuth();
  const {
    messages,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMessages(conversation._id);
  const pending = usePendingMessages(conversation._id);
  const { retry, dismiss } = useSendMessage(conversation._id);

  const isGroup = conversation.type === "group";

  const nameById = useMemo(() => {
    const map = new Map<string, string>();
    if (user) map.set(user._id, "You");
    if (conversation.type === "group") {
      for (const p of conversation.participants) map.set(p._id, p.name);
    } else {
      map.set(conversation.participant._id, conversation.participant.name);
    }
    return map;
  }, [conversation, user]);

  const bubbles: BubbleData[] = useMemo(() => {
    const confirmed: BubbleData[] = messages.map((m) => ({
      id: m._id,
      senderId: m.sender,
      text: m.text,
      createdAt: m.createdAt,
      status: undefined,
    }));
    const inFlight: BubbleData[] = pending.map((p) => ({
      id: p.clientId,
      senderId: user?._id ?? "",
      text: p.text,
      createdAt: p.createdAt,
      status: p.status,
    }));
    return [...confirmed, ...inFlight];
  }, [messages, pending, user?._id]);

  const { containerRef, hasNewBelow, scrollToBottom } = useAutoScroll(bubbles);
  const dayGroups = useMemo(() => groupByDay(bubbles), [bubbles]);

  if (isLoading) return <MessageListSkeleton />;

  if (isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-muted-foreground">Couldn't load this conversation's messages.</p>
        <button
          onClick={() => refetch()}
          className="rounded-full border border-border px-4 py-1.5 text-xs font-medium hover:bg-surface-2"
        >
          Try again
        </button>
      </div>
    );
  }

  if (bubbles.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-sm font-medium">Say hello 👋</p>
        <p className="text-xs text-muted-foreground">This is the very start of your conversation.</p>
      </div>
    );
  }

  return (
    <div className="relative flex-1 overflow-hidden">
      <div ref={containerRef} className="h-full overflow-y-auto scrollbar-thin px-4 py-4 sm:px-6">
        {hasNextPage && (
          <div className="mb-3 flex justify-center">
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-surface-2 disabled:opacity-50"
            >
              {isFetchingNextPage && <Loader2 className="h-3 w-3 animate-spin" />}
              Load earlier messages
            </button>
          </div>
        )}

        {dayGroups.map((group) => (
          <div key={group.label}>
            <DayDivider label={group.label} />
            <div className="space-y-1.5">
              {group.items.map((bubble, idx) => {
                const prev = group.items[idx - 1];
                const showSender = !prev || prev.senderId !== bubble.senderId;
                const isMine = bubble.senderId === user?._id;
                return (
                  <MessageBubble
                    key={bubble.createdAt}
                    bubble={bubble}
                    senderName={nameById.get(bubble.senderId) ?? "Unknown"}
                    isMine={isMine}
                    showSender={showSender}
                    isGroup={isGroup}
                    onRetry={bubble.status === "failed" ? () => retry(bubble.id) : undefined}
                    onDismiss={bubble.status === "failed" ? () => dismiss(bubble.id) : undefined}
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

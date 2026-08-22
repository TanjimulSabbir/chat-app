"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn, formatRelativeShort, initials, stringToHue } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-provider";
import { useUnreadCount } from "@/lib/store/ui-store";
import type { Conversation } from "@/lib/types";

export function conversationDisplayName(conversation: Conversation) {
  return conversation.type === "group" ? conversation.name : conversation.participant.name;
}

export function ConversationItem({
  conversation,
  active,
}: {
  conversation: Conversation;
  active: boolean;
}) {
  const { user } = useAuth();
  const name = conversationDisplayName(conversation);
  const hue = stringToHue(conversation._id);
  const preview = conversation.lastMessage?.text || "No messages yet";
  const isMine = !!conversation.lastMessage?.sender && conversation.lastMessage.sender === user?._id;
  const isGroup = conversation.type === "group";
  const unread = useUnreadCount(conversation._id);
  const hasUnread = unread > 0 && !active;

  return (
    <Link
      href={`/chat?c=${conversation._id}`}
      aria-current={active ? "true" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-2",
        active && "bg-surface-2"
      )}
    >
      <Avatar className="h-11 w-11 shrink-0">
        <AvatarFallback style={{ backgroundColor: `hsl(${hue} 70% 42%)` }}>
          {isGroup ? <Users className="h-4.5 w-4.5" /> : initials(name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className={cn("truncate text-sm", hasUnread ? "font-semibold" : "font-medium")}>{name}</span>
          {conversation.lastMessage?.createdAt && (
            <span
              className={cn(
                "shrink-0 text-[11px]",
                hasUnread ? "font-medium text-primary" : "text-muted-foreground"
              )}
            >
              {formatRelativeShort(conversation.lastMessage.createdAt)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className={cn("truncate text-xs", hasUnread ? "text-foreground/90" : "text-muted-foreground")}>
            {isMine && <span className="text-muted-foreground/70">You: </span>}
            {preview}
          </p>
          {hasUnread && (
            <span
              aria-label={`${unread} unread ${unread === 1 ? "message" : "messages"}`}
              className="flex h-5 min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

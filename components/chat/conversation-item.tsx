"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn, formatRelativeShort, initials, stringToHue } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-provider";
import type { Conversation } from "@/lib/types";

function conversationDisplayName(
  conversation: Conversation,
  currentUserId: string,
) {
  if (conversation.type === "group")
    return conversation.name ?? "Unnamed group";
  const other = conversation.members.find((m) => m._id !== currentUserId);
  return other?.name ?? "Unknown user";
}

export function ConversationItem({
  conversation,
  active,
}: {
  conversation: Conversation;
  active: boolean;
}) {
  const { user } = useAuth();
  const name = conversationDisplayName(conversation, user?._id ?? "");
  const hue = stringToHue(conversation._id);
  const preview = conversation.lastMessage?.text ?? "No messages yet";
  const isMine = conversation.lastMessage?.senderId === user?._id;

  return (
    <Link
      href={`/chat?c=${conversation._id}`}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-2",
        active && "bg-surface-2",
      )}
    >
      <Avatar className="h-11 w-11 shrink-0">
        <AvatarFallback style={{ backgroundColor: `hsl(${hue} 70% 42%)` }}>
          {conversation.type === "group" ? (
            <Users className="h-4.5 w-4.5" />
          ) : (
            initials(name)
          )}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium">{name}</span>
          {conversation.lastMessage && (
            <span className="shrink-0 text-[11px] text-muted-foreground">
              {formatRelativeShort(conversation.lastMessage.createdAt)}
            </span>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {isMine && <span className="text-muted-foreground/70">You: </span>}
          {preview}
        </p>
      </div>
    </Link>
  );
}

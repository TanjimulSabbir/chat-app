"use client";

import { useState } from "react";
import { ArrowLeft, Users, Info, Wifi, WifiOff } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-provider";
import { useSocket } from "@/lib/socket/socket-provider";
import { initials, stringToHue } from "@/lib/utils";
import { GroupInfoSheet } from "@/components/chat/group-info-sheet";
import type { Conversation } from "@/lib/types";

export function ChatHeader({ conversation }: { conversation: Conversation }) {
  const { user } = useAuth();
  const { status } = useSocket();
  const [infoOpen, setInfoOpen] = useState(false);

  const isGroup = conversation.type === "group";
  const name = isGroup
    ? (conversation.name ?? "Unnamed group")
    : (conversation.members.find((m) => m._id !== user?._id)?.name ??
      "Unknown user");
  const subtitle = isGroup
    ? `${conversation.members.length} members`
    : (conversation.members.find((m) => m._id !== user?._id)?.phone ?? "");
  const hue = stringToHue(conversation._id);

  return (
    <>
      <div className="flex items-center gap-3 border-b border-border px-3 py-3 sm:px-5">
        <Link
          href="/chat"
          className="rounded-full p-1.5 hover:bg-surface-2 md:hidden"
          aria-label="Back to conversations"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </Link>

        <button
          onClick={() => isGroup && setInfoOpen(true)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <Avatar className="h-10 w-10">
            <AvatarFallback style={{ backgroundColor: `hsl(${hue} 70% 42%)` }}>
              {isGroup ? <Users className="h-4.5 w-4.5" /> : initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </button>

        <div
          title={status === "connected" ? "Live" : "Reconnecting…"}
          className="hidden items-center gap-1 rounded-full border border-border px-2 py-1 text-[11px] text-muted-foreground sm:flex"
        >
          {status === "connected" ? (
            <Wifi className="h-3 w-3 text-mint" />
          ) : (
            <WifiOff className="h-3 w-3 animate-pulse text-accent" />
          )}
          {status === "connected" ? "Live" : "Reconnecting"}
        </div>

        {isGroup && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setInfoOpen(true)}
            aria-label="Group info"
          >
            <Info className="h-4.5 w-4.5" />
          </Button>
        )}
      </div>

      {isGroup && (
        <GroupInfoSheet
          conversation={conversation}
          open={infoOpen}
          onOpenChange={setInfoOpen}
        />
      )}
    </>
  );
}

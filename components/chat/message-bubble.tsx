"use client";

import { Check, CheckCheck, Clock, AlertCircle } from "lucide-react";
import { cn, formatMessageTime, initials, stringToHue } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Message } from "@/lib/types";

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  showSender: boolean;
  isGroup: boolean;
}

export function MessageBubble({ message, isMine, showSender, isGroup }: MessageBubbleProps) {
  const hue = stringToHue(message.senderId);

  return (
    <div className={cn("flex items-end gap-2", isMine ? "flex-row-reverse" : "flex-row")}>
      {isGroup && !isMine ? (
        <Avatar className={cn("h-6 w-6 shrink-0", !showSender && "opacity-0")}>
          <AvatarFallback className="text-[9px]" style={{ backgroundColor: `hsl(${hue} 70% 42%)` }}>
            {initials(message.senderName)}
          </AvatarFallback>
        </Avatar>
      ) : null}

      <div className={cn("flex max-w-[75%] flex-col gap-0.5 sm:max-w-[60%]", isMine ? "items-end" : "items-start")}>
        {isGroup && !isMine && showSender && (
          <span className="px-1 text-[11px] font-medium text-muted-foreground">{message.senderName}</span>
        )}
        <div
          className={cn(
            "whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm",
            isMine
              ? "rounded-br-sm bg-primary text-primary-foreground"
              : "rounded-bl-sm bg-surface-2 text-foreground"
          )}
        >
          {message.text}
        </div>
        <div
          className={cn(
            "flex items-center gap-1 px-1 text-[10px] text-muted-foreground",
            isMine && "flex-row-reverse"
          )}
        >
          <span>{formatMessageTime(message.createdAt)}</span>
          {isMine && <MessageStatusIcon status={message.status} />}
        </div>
      </div>
    </div>
  );
}

function MessageStatusIcon({ status }: { status?: Message["status"] }) {
  if (status === "sending") return <Clock className="h-3 w-3" />;
  if (status === "failed") return <AlertCircle className="h-3 w-3 text-destructive" />;
  if (status === "sent") return <Check className="h-3 w-3" />;
  return <CheckCheck className="h-3 w-3 text-mint" />;
}

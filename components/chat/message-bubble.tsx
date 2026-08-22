"use client";

import { Check, CheckCheck, Clock, AlertCircle } from "lucide-react";
import { cn, formatMessageTime, initials, stringToHue } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

/** A confirmed server Message and an in-flight/failed local bubble, normalized to one shape for rendering. */
export interface BubbleData {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
  status?: "sending" | "failed";
}

interface MessageBubbleProps {
  bubble: BubbleData;
  senderName: string;
  isMine: boolean;
  showSender: boolean;
  isGroup: boolean;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function MessageBubble({
  bubble,
  senderName,
  isMine,
  showSender,
  isGroup,
  onRetry,
  onDismiss,
}: MessageBubbleProps) {
  const hue = stringToHue(bubble.senderId);
  const failed = bubble.status === "failed";

  return (
    <div className={cn("flex items-end gap-2", isMine ? "flex-row-reverse" : "flex-row")}>
      {isGroup && !isMine ? (
        <Avatar className={cn("h-6 w-6 shrink-0", !showSender && "opacity-0")}>
          <AvatarFallback className="text-[9px]" style={{ backgroundColor: `hsl(${hue} 70% 42%)` }}>
            {initials(senderName)}
          </AvatarFallback>
        </Avatar>
      ) : null}

      <div className={cn("flex max-w-[75%] flex-col gap-0.5 sm:max-w-[60%]", isMine ? "items-end" : "items-start")}>
        {isGroup && !isMine && showSender && (
          <span className="px-1 text-[11px] font-medium text-muted-foreground">{senderName}</span>
        )}
        <div
          className={cn(
            "whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm",
            isMine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-surface-2 text-foreground",
            failed && "bg-destructive/10 text-foreground ring-1 ring-destructive/40"
          )}
        >
          {bubble.text}
        </div>
        <div
          className={cn(
            "flex items-center gap-1 px-1 text-[10px] text-muted-foreground",
            isMine && "flex-row-reverse"
          )}
        >
          <span>{formatMessageTime(bubble.createdAt)}</span>
          {isMine && <MessageStatusIcon status={bubble.status} />}
          {failed && (
            <>
              <button onClick={onRetry} className="font-medium text-destructive underline-offset-2 hover:underline">
                Retry
              </button>
              <button onClick={onDismiss} className="text-muted-foreground underline-offset-2 hover:underline">
                Dismiss
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MessageStatusIcon({ status }: { status?: BubbleData["status"] }) {
  if (status === "sending") return <Clock className="h-3 w-3" />;
  if (status === "failed") return <AlertCircle className="h-3 w-3 text-destructive" />;
  return <CheckCheck className="h-3 w-3 text-mint" />;
}

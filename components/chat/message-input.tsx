"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { SendHorizonal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSendMessage } from "@/lib/hooks/use-send-message";
import { cn } from "@/lib/utils";

export function MessageInput({ conversationId }: { conversationId: string }) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { mutate, isPending } = useSendMessage(conversationId);

  const canSend = value.trim().length > 0;

  function handleSend() {
    const text = value.trim();
    if (!text) return; // empty messages are never sendable
    mutate(text);
    setValue("");
    requestAnimationFrame(() => {
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    });
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="border-t border-border bg-background p-3 sm:p-4">
      <div className="flex items-end gap-2 rounded-2xl border border-border bg-surface p-1.5 pl-4 focus-within:ring-2 focus-within:ring-ring">
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
          }}
          onKeyDown={handleKeyDown}
          placeholder="Write a message…"
          rows={1}
          className="min-h-[36px] flex-1 border-0 bg-transparent p-0 py-1.5 shadow-none focus-visible:ring-0"
        />
        <Button
          size="icon"
          onClick={handleSend}
          disabled={!canSend}
          className={cn("h-9 w-9 shrink-0 rounded-full transition-transform", canSend && "scale-100")}
          aria-label="Send message"
        >
          <SendHorizonal className="h-4 w-4" />
        </Button>
      </div>
      {isPending && <p className="mt-1.5 pl-1 text-[11px] text-muted-foreground">Sending…</p>}
    </div>
  );
}

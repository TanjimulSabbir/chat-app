"use client";

import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ChatEmptyState({ onCompose }: { onCompose: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-2 text-primary">
        <MessageCircle className="h-7 w-7" />
      </div>
      <div>
        <p className="font-display text-lg font-semibold">Your messages live here</p>
        <p className="mt-1 max-w-xs text-sm text-muted-foreground">
          Pick a conversation on the left, or start a new one to get talking.
        </p>
      </div>
      <Button onClick={onCompose}>Start a conversation</Button>
    </div>
  );
}

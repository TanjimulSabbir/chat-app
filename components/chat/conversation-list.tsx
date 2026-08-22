"use client";

import { useMemo, useState } from "react";
import { Search, MessageSquarePlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useConversations } from "@/lib/hooks/use-conversations";
import { useAuth } from "@/lib/auth/auth-provider";
import { ConversationItem } from "@/components/chat/conversation-item";
import { ConversationListSkeleton } from "@/lib/skeletons/conversation-list-skeleton";
import type { Conversation } from "@/lib/types";

function nameOf(conversation: Conversation, uid: string) {
  if (conversation.type === "group") {
    return conversation.participant.name ?? "";
  }

  return conversation.participant.name ?? "";
}

export function ConversationList({
  activeId,
  onCompose,
}: {
  activeId: string | null;
  onCompose: () => void;
}) {
  const { data: response, isLoading, isError } = useConversations();
  const { user } = useAuth();

  const [query, setQuery] = useState("");

  const conversations = response?.data ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    if (!q) {
      return conversations;
    }

    return conversations.filter((conversation) =>
      nameOf(conversation, user?._id ?? "")
        .toLowerCase()
        .includes(q),
    );
  }, [conversations, query, user?._id]);


  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {isLoading && <ConversationListSkeleton />}

        {isError && (
          <div className="p-6 text-center text-sm text-muted-foreground">
            Couldn't load your conversations. Pull to refresh or try again
            shortly.
          </div>
        )}

        {!isLoading && !isError && filtered.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-muted-foreground">
              <MessageSquarePlus className="h-5 w-5" />
            </div>

            <div>
              <p className="text-sm font-medium">
                {query ? "No conversations match" : "No conversations yet"}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {query
                  ? "Try a different name."
                  : "Start one by searching for a name or number."}
              </p>
            </div>

            {!query && (
              <button
                onClick={onCompose}
                className="mt-1 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                New conversation
              </button>
            )}
          </div>
        )}

        {!isLoading &&
          !isError &&
          filtered.map((conversation) => (
            <ConversationItem
              key={conversation._id}
              conversation={conversation}
              active={conversation._id === activeId}
            />
          ))}
      </div>
    </div>
  );
}

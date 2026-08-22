import { ConversationListSkeleton } from "@/lib/skeletons/conversation-list-skeleton";
import { ChatHeaderSkeleton } from "@/lib/skeletons/chat-header-skeleton";
import { MessageListSkeleton } from "@/lib/skeletons/message-list-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** Full-panel fallback for the /chat route segment while its client shell hydrates. */
export function ChatPageSkeleton() {
  return (
    <div className="flex h-dvh w-full">
      <aside className="hidden w-full max-w-xs shrink-0 flex-col border-r border-border md:flex">
        <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
        <ConversationListSkeleton />
      </aside>
      <section className="flex flex-1 flex-col">
        <ChatHeaderSkeleton />
        <MessageListSkeleton />
        <div className="border-t border-border p-4">
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
      </section>
    </div>
  );
}

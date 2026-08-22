"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-provider";
import { SidebarHeader } from "@/components/layout/sidebar-header";
import { ConversationList } from "@/components/chat/conversation-list";
import { ChatPanel } from "@/components/chat/chat-panel";
import { NewDirectDialog } from "@/components/chat/new-direct-dialog";
import { NewGroupDialog } from "@/components/chat/new-group-dialog";
import { ChatPageSkeleton } from "@/lib/skeletons/chat-page-skeleton";

export function AppShell() {
  const { ready } = useAuth();
  const searchParams = useSearchParams();
  const activeId = searchParams.get("c");

  const [directOpen, setDirectOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);

  if (!ready) return <ChatPageSkeleton />;

  return (
    <div className="flex h-dvh w-full overflow-hidden">
      <aside
        className={cn(
          "w-full shrink-0 flex-col border-r border-border md:flex md:max-w-xs",
          activeId ? "hidden" : "flex"
        )}
      >
        <SidebarHeader onNewDirect={() => setDirectOpen(true)} onNewGroup={() => setGroupOpen(true)} />
        <ConversationList activeId={activeId} onCompose={() => setDirectOpen(true)} />
      </aside>

      <section className={cn("flex-1 flex-col md:flex", activeId ? "flex" : "hidden")}>
        <ChatPanel conversationId={activeId} onCompose={() => setDirectOpen(true)} />
      </section>

      <NewDirectDialog open={directOpen} onOpenChange={setDirectOpen} />
      <NewGroupDialog open={groupOpen} onOpenChange={setGroupOpen} />
    </div>
  );
}

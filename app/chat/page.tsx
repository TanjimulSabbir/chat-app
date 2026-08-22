import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ChatPageSkeleton } from "@/lib/skeletons/chat-page-skeleton";

export const metadata = { title: "Messages — PulseChat" };
export default function ChatPage() {
  return (
    <Suspense fallback={<ChatPageSkeleton />}>
      <AppShell />
    </Suspense>
  );
}

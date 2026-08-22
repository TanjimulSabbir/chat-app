import { Skeleton } from "@/components/ui/skeleton";

export function ChatHeaderSkeleton() {
  return (
    <div className="flex items-center gap-3 border-b border-border px-5 py-3.5">
      <Skeleton className="h-10 w-10 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-2.5 w-20" />
      </div>
    </div>
  );
}

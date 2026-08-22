import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function MessageListSkeleton() {
  const widths = ["w-40", "w-56", "w-28", "w-64", "w-36", "w-48"];
  return (
    <div className="flex flex-1 flex-col justify-end gap-3 p-6">
      {widths.map((w, i) => (
        <div key={i} className={cn("flex", i % 3 === 1 ? "justify-end" : "justify-start")}>
          <Skeleton className={cn("h-9 rounded-2xl", w)} />
        </div>
      ))}
    </div>
  );
}

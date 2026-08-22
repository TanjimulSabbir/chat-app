import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Lightweight scroll container (native overflow + thin-scrollbar utility)
 * instead of pulling in @radix-ui/react-scroll-area — keeps bundle small
 * and gives us a plain DOM node to drive imperative auto-scroll logic on.
 */
const ScrollArea = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cn("overflow-y-auto scrollbar-thin", className)} {...props}>
      {children}
    </div>
  )
);
ScrollArea.displayName = "ScrollArea";

export { ScrollArea };

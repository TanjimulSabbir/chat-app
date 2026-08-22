"use client";

import { useState } from "react";
import { Search, Loader2, UserPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useUserSearch } from "@/lib/hooks/use-user-search";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useStartDirectConversation } from "@/lib/hooks/use-conversation-mutations";
import { initials, stringToHue } from "@/lib/utils";

export function NewDirectDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const { data, isFetching } = useUserSearch(useDebouncedValue(query));
  const { mutate, isPending } = useStartDirectConversation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New conversation</DialogTitle>
          <DialogDescription>Search by name or phone number.</DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Ada or +1 555…"
            className="pl-9"
          />
        </div>

        <div className="mt-3 max-h-72 space-y-1 overflow-y-auto scrollbar-thin">
          {isFetching && (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          )}

          {!isFetching && query.trim() && (data?.length ?? 0) === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No one matches “{query}”.
            </p>
          )}

          {!isFetching &&
            data?.map((u) => {
              const hue = stringToHue(u._id);
              return (
                <button
                  key={u._id}
                  disabled={isPending}
                  onClick={() =>
                    mutate(u._id, { onSuccess: () => onOpenChange(false) })
                  }
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-surface-2 disabled:opacity-50"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarFallback
                      style={{ backgroundColor: `hsl(${hue} 70% 42%)` }}
                    >
                      {initials(u.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{u.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {u.phone}
                    </p>
                  </div>
                  <UserPlus className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              );
            })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

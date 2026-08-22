"use client";

import { useState } from "react";
import { Search, Loader2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useUserSearch } from "@/lib/hooks/use-user-search";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useCreateGroup } from "@/lib/hooks/use-conversation-mutations";
import { initials, stringToHue } from "@/lib/utils";
import type { User } from "@/lib/types";

export function NewGroupDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<User[]>([]);
  const { data, isFetching } = useUserSearch(useDebouncedValue(query));
  const { mutate, isPending } = useCreateGroup();

  const results = (data ?? []).filter(
    (u) => !selected.some((s) => s._id === u._id),
  );
  // A group needs at least three total members (creator + two more).
  const canCreate = name.trim().length > 0 && selected.length >= 2;

  function reset() {
    setName("");
    setQuery("");
    setSelected([]);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) reset();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a group</DialogTitle>
          <DialogDescription>
            Name your group and add at least two other people.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="group-name">Group name</Label>
            <Input
              id="group-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Project Team"
            />
          </div>

          {selected.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selected.map((u) => (
                <Badge key={u._id} variant="secondary" className="gap-1 pr-1">
                  {u.name}
                  <button
                    onClick={() =>
                      setSelected((s) => s.filter((x) => x._id !== u._id))
                    }
                    className="rounded-full p-0.5 hover:bg-background/40"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Add members by name or phone"
              className="pl-9"
            />
          </div>

          <div className="max-h-52 space-y-1 overflow-y-auto scrollbar-thin">
            {isFetching && (
              <div className="flex items-center justify-center py-6 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            )}
            {!isFetching &&
              results.map((u) => {
                const hue = stringToHue(u._id);
                return (
                  <button
                    key={u._id}
                    onClick={() => {
                      setSelected((s) => [...s, u]);
                      setQuery("");
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-surface-2"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback
                        className="text-[10px]"
                        style={{ backgroundColor: `hsl(${hue} 70% 42%)` }}
                      >
                        {initials(u.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm">{u.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {u.phone}
                      </p>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>

        <DialogFooter>
          <Button
            onClick={() =>
              mutate(
                {
                  name: name.trim(),
                  participantIds: selected.map((s) => s._id),
                },
                {
                  onSuccess: () => {
                    onOpenChange(false);
                    reset();
                  },
                },
              )
            }
            disabled={!canCreate || isPending}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              `Create group${selected.length ? ` (${selected.length + 1})` : ""}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

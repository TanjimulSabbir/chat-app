"use client";

import { useState } from "react";
import {
  Crown,
  LogOut,
  Search,
  ShieldPlus,
  UserMinus,
  Users,
  Loader2,
  Pencil,
  Check,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth/auth-provider";
import { initials, stringToHue } from "@/lib/utils";
import {
  useAddParticipants,
  usePromoteAdmin,
  useRemoveParticipant,
  useRenameGroup,
} from "@/lib/hooks/use-conversation-mutations";
import { useUserSearch } from "@/lib/hooks/use-user-search";
import type { Conversation } from "@/lib/types";

export function GroupInfoSheet({
  conversation,
  open,
  onOpenChange,
}: {
  conversation: Conversation;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { user } = useAuth();
  const isAdmin = !!user && conversation.adminIds.includes(user._id);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(conversation.name ?? "");
  const [addQuery, setAddQuery] = useState("");

  const rename = useRenameGroup(conversation._id);
  const remove = useRemoveParticipant(conversation._id);
  const promote = usePromoteAdmin(conversation._id);
  const add = useAddParticipants(conversation._id);
  const { data: candidates, isFetching } = useUserSearch(addQuery);

  const addable = (candidates ?? []).filter(
    (c) => !conversation.members.some((m) => m._id === c._id),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Group info</SheetTitle>
          <SheetDescription>
            Manage members and settings for this group.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col items-center gap-3 py-2">
          <Avatar className="h-16 w-16">
            <AvatarFallback
              className="text-lg"
              style={{
                backgroundColor: `hsl(${stringToHue(conversation._id)} 70% 42%)`,
              }}
            >
              <Users className="h-6 w-6" />
            </AvatarFallback>
          </Avatar>

          {editingName ? (
            <div className="flex w-full items-center gap-2">
              <Input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="text-center"
                autoFocus
              />
              <Button
                size="icon"
                variant="secondary"
                onClick={() => {
                  if (nameDraft.trim()) rename.mutate(nameDraft.trim());
                  setEditingName(false);
                }}
              >
                <Check className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <button
              disabled={!isAdmin}
              onClick={() => setEditingName(true)}
              className="flex items-center gap-1.5 font-display text-lg font-semibold disabled:pointer-events-none"
            >
              {conversation.name}
              {isAdmin && (
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
              )}
            </button>
          )}
          <p className="text-xs text-muted-foreground">
            {conversation.members.length} members
          </p>
        </div>

        <Separator className="my-4" />

        {isAdmin && (
          <div className="mb-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Add members
            </p>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={addQuery}
                onChange={(e) => setAddQuery(e.target.value)}
                placeholder="Search people to add"
                className="pl-9"
              />
            </div>
            {isFetching && (
              <Loader2 className="mx-auto h-4 w-4 animate-spin text-muted-foreground" />
            )}
            {addable.map((u) => (
              <button
                key={u._id}
                onClick={() =>
                  add.mutate([u._id], { onSuccess: () => setAddQuery("") })
                }
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface-2"
              >
                <Avatar className="h-7 w-7">
                  <AvatarFallback
                    className="text-[10px]"
                    style={{
                      backgroundColor: `hsl(${stringToHue(u._id)} 70% 42%)`,
                    }}
                  >
                    {initials(u.name)}
                  </AvatarFallback>
                </Avatar>
                {u.name}
              </button>
            ))}
          </div>
        )}

        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Members
        </p>
        <div className="space-y-1">
          {conversation.members.map((m) => {
            const memberIsAdmin = conversation.adminIds.includes(m._id);
            const isSelf = m._id === user?._id;
            return (
              <div
                key={m._id}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5"
              >
                <Avatar className="h-8 w-8">
                  <AvatarFallback
                    className="text-[10px]"
                    style={{
                      backgroundColor: `hsl(${stringToHue(m._id)} 70% 42%)`,
                    }}
                  >
                    {initials(m.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">
                    {m.name}{" "}
                    {isSelf && (
                      <span className="text-muted-foreground">(you)</span>
                    )}
                  </p>
                </div>
                {memberIsAdmin && (
                  <Badge variant="default" className="gap-1">
                    <Crown className="h-3 w-3" /> Admin
                  </Badge>
                )}
                {isAdmin && !memberIsAdmin && !isSelf && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => promote.mutate(m._id)}
                    title="Promote to admin"
                  >
                    <ShieldPlus className="h-4 w-4" />
                  </Button>
                )}
                {(isAdmin && !isSelf) || isSelf ? (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => remove.mutate(m._id)}
                    title={isSelf ? "Leave group" : "Remove member"}
                  >
                    {isSelf ? (
                      <LogOut className="h-4 w-4" />
                    ) : (
                      <UserMinus className="h-4 w-4" />
                    )}
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}

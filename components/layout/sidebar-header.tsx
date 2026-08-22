"use client";

import { MessageCircle, Plus, UserRound, Users, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth/auth-provider";
import { initials, stringToHue } from "@/lib/utils";

export function SidebarHeader({
  onNewDirect,
  onNewGroup,
}: {
  onNewDirect: () => void;
  onNewGroup: () => void;
}) {
  const { user, signOut } = useAuth();

  return (
    <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <MessageCircle className="h-4 w-4" strokeWidth={2.5} />
        </div>
        <span className="font-display text-base font-semibold">PulseChat</span>
      </div>

      <div className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="New conversation">
              <Plus className="h-4.5 w-4.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onNewDirect}>
              <UserRound className="mr-2 h-4 w-4" /> New direct message
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onNewGroup}>
              <Users className="mr-2 h-4 w-4" /> New group
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button aria-label="Account menu" className="rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarFallback
                  style={{
                    backgroundColor: `hsl(${stringToHue(user?._id ?? "u")} 70% 42%)`,
                  }}
                >
                  {initials(user?.name ?? "?")}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{user?.name}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={signOut}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="mr-2 h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

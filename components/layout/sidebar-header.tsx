"use client";

import { MessageCircle, Plus, UserRound, Users, LogOut, Bell, BellOff, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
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
import { useUiStore } from "@/lib/store/ui-store";
import { requestNotificationPermission } from "@/lib/notifications/browser-notify";
import { unlockAudio } from "@/lib/notifications/sound";

export function SidebarHeader({
  onNewDirect,
  onNewGroup,
}: {
  onNewDirect: () => void;
  onNewGroup: () => void;
}) {
  const { user, signOut } = useAuth();
  const soundMuted = useUiStore((s) => s.soundMuted);
  const toggleSound = useUiStore((s) => s.toggleSound);
  const notificationsEnabled = useUiStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useUiStore((s) => s.setNotificationsEnabled);

  async function handleToggleNotifications() {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      toast.message("Notifications turned off");
      return;
    }
    const permission = await requestNotificationPermission();
    if (permission === "granted") {
      setNotificationsEnabled(true);
      toast.success("Notifications enabled");
    } else if (permission === "denied") {
      toast.error("Notifications blocked", {
        description: "Allow notifications for this site in your browser settings to enable them.",
      });
    } else if (permission === "unsupported") {
      toast.error("Notifications aren't supported in this browser");
    }
  }

  function handleToggleSound() {
    unlockAudio();
    toggleSound();
    toast.message(soundMuted ? "Message sounds on" : "Message sounds off");
  }

  return (
    <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <MessageCircle className="h-4 w-4" strokeWidth={2.5} />
        </div>
        <span className="font-display text-base font-semibold">PulseChat</span>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleToggleSound}
          aria-label={soundMuted ? "Unmute message sounds" : "Mute message sounds"}
          title={soundMuted ? "Unmute message sounds" : "Mute message sounds"}
        >
          {soundMuted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
        </Button>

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
            <DropdownMenuItem onClick={handleToggleNotifications}>
              {notificationsEnabled ? (
                <Bell className="mr-2 h-4 w-4" />
              ) : (
                <BellOff className="mr-2 h-4 w-4" />
              )}
              {notificationsEnabled ? "Notifications on" : "Turn on notifications"}
            </DropdownMenuItem>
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

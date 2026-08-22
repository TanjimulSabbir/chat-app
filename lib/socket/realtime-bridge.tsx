"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSocket } from "@/lib/socket/socket-provider";
import { useAuth } from "@/lib/auth/auth-provider";
import { conversationsKey } from "@/lib/hooks/use-conversations";
import { messagesKey } from "@/lib/hooks/use-messages";
import { useUiStore } from "@/lib/store/ui-store";
import { playIncomingSound, playConnectedSound, unlockAudio } from "@/lib/notifications/sound";
import { showBrowserNotification } from "@/lib/notifications/browser-notify";
import { consumeSelfAction } from "@/lib/notifications/self-action-guard";
import { conversationDisplayName } from "@/components/chat/conversation-item";
import type { Conversation, ConversationUpdatedPayload, Message } from "@/lib/types";

const MAX_SEEN_IDS = 500;

function conversationName(conversations: Conversation[] | undefined, id: string): string {
  const found = conversations?.find((c) => c._id === id);
  return found ? conversationDisplayName(found) : "a conversation";
}

function senderName(conversation: Conversation | undefined, senderId: string): string {
  if (!conversation) return "Someone";
  if (conversation.type === "direct") return conversation.participant.name;
  return conversation.participants.find((p) => p._id === senderId)?.name ?? "Someone";
}

function reasonToast(reason: string, name: string): { title: string } | null {
  switch (reason) {
    case "created":
      return { title: `Added to "${name}"` };
    case "renamed":
      return { title: `"${name}" was renamed` };
    case "members_changed":
      return { title: `"${name}" members updated` };
    case "admins_changed":
      return { title: `"${name}" admins updated` };
    default:
      return null;
  }
}

/**
 * Mounted once near the root. Owns every cross-cutting realtime side effect
 * that shouldn't live inside a per-conversation hook: unread badges, "New
 * message from X" toasts, browser notifications, message sounds, and
 * resyncing the cache after a reconnect or a spell offline. The actual
 * cache writes for messages/conversations stay in use-messages.ts and
 * use-conversations.ts — this component only reacts to the same events for
 * notification purposes, so removing it never breaks data correctness.
 */
export function RealtimeBridge() {
  const { socket, status } = useSocket();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const soundMuted = useUiStore((s) => s.soundMuted);
  const notificationsEnabled = useUiStore((s) => s.notificationsEnabled);
  const incrementUnread = useUiStore((s) => s.incrementUnread);

  const seenMessageIds = useRef<Set<string>>(new Set());
  const wasEverConnected = useRef(false);
  const wasDisconnected = useRef(false);

  // Unlock the synthesized audio on the first real user gesture (autoplay policy).
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // Track tab focus so the bridge can tell an open, focused conversation
  // apart from one merely mounted in the background.
  useEffect(() => {
    const onFocus = () => useUiStore.getState().setWindowFocused(true);
    const onBlur = () => useUiStore.getState().setWindowFocused(false);
    const onVisibility = () => useUiStore.getState().setWindowFocused(document.visibilityState === "visible");
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Resync on reconnect / regained connectivity: sockets can miss events
  // entirely while disconnected, so pull the authoritative state back down
  // instead of trusting the buffer. Also resync when the browser comes back
  // online, independent of the socket's own reconnection timing.
  useEffect(() => {
    if (status === "connected") {
      if (wasDisconnected.current) {
        queryClient.invalidateQueries({ queryKey: conversationsKey });
        const active = useUiStore.getState().activeConversationId;
        if (active) queryClient.invalidateQueries({ queryKey: messagesKey(active) });
        if (wasEverConnected.current && !soundMuted) playConnectedSound();
        toast.message("Back online", { description: "Synced your latest messages." });
      }
      wasEverConnected.current = true;
      wasDisconnected.current = false;
    } else {
      wasDisconnected.current = true;
    }
  }, [status, queryClient, soundMuted]);

  useEffect(() => {
    function onOnline() {
      queryClient.invalidateQueries({ queryKey: conversationsKey });
      const active = useUiStore.getState().activeConversationId;
      if (active) queryClient.invalidateQueries({ queryKey: messagesKey(active) });
    }
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [queryClient]);

  // The actual notification pipeline for incoming messages.
  useEffect(() => {
    if (!socket || !user) return;

    const onMessage = (message: Message) => {
      if (seenMessageIds.current.has(message._id)) return;
      seenMessageIds.current.add(message._id);
      if (seenMessageIds.current.size > MAX_SEEN_IDS) {
        const [oldest] = seenMessageIds.current;
        if (oldest) seenMessageIds.current.delete(oldest);
      }

      if (message.sender === user._id) return; // never notify on our own message's echo

      const conversations = queryClient.getQueryData<Conversation[]>(conversationsKey);
      const conversation = conversations?.find((c) => c._id === message.conversation);
      const name = senderName(conversation, message.sender);

      const { activeConversationId, windowFocused } = useUiStore.getState();
      const isOpenAndFocused = activeConversationId === message.conversation && windowFocused;

      if (!soundMuted) playIncomingSound();

      if (!isOpenAndFocused) {
        incrementUnread(message.conversation);
        toast.message(`New message from ${name}`, {
          description: message.text.length > 80 ? `${message.text.slice(0, 80)}…` : message.text,
        });
      }

      if (document.visibilityState !== "visible" && notificationsEnabled) {
        showBrowserNotification({
          title: `New message from ${name}`,
          body: message.text,
          tag: `message-${message.conversation}`,
          onClick: () => {
            window.location.href = `/chat?c=${message.conversation}`;
          },
        });
      }
    };

    const onConversationUpdated = (conversation: ConversationUpdatedPayload) => {
      if (consumeSelfAction(conversation._id, "created")) return;
      if (consumeSelfAction(conversation._id, "renamed")) return;
      if (consumeSelfAction(conversation._id, "members_changed")) return;
      if (consumeSelfAction(conversation._id, "admins_changed")) return;

      const conversations = queryClient.getQueryData<Conversation[]>(conversationsKey);
      const name = conversation.name || conversationName(conversations, conversation._id);
      // The wire event doesn't tell us *which* reason fired for events this
      // client didn't originate — a "members_changed" is the most common
      // remote case (invited into a new group also arrives shaped like an
      // update to an unseen id), so fall back to that copy.
      const existed = conversations?.some((c) => c._id === conversation._id);
      const copy = !existed ? reasonToast("created", name) : reasonToast("members_changed", name);
      if (copy) toast.message(copy.title);
    };

    socket.on("message:new", onMessage);
    socket.on("conversation:updated", onConversationUpdated);
    return () => {
      socket.off("message:new", onMessage);
      socket.off("conversation:updated", onConversationUpdated);
    };
  }, [socket, user, queryClient, soundMuted, notificationsEnabled, incrementUnread]);

  return null;
}

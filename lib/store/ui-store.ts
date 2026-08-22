"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Client-only UI state that doesn't belong in TanStack Query (server state)
 * or plain component state (needs to be read from multiple, unrelated parts
 * of the tree: the realtime bridge, the sidebar list, the header, message
 * input). Kept intentionally small — everything else stays local state or
 * query cache.
 *
 * `unreadCounts` and the sound/notification preferences persist across
 * reloads; `activeConversationId` and `windowFocused` are session-only and
 * are excluded from the persisted slice via `partialize`.
 */
interface UiState {
  /** conversationId currently open in the chat panel, or null. */
  activeConversationId: string | null;
  /** whether the browser tab currently has focus. */
  windowFocused: boolean;
  /** unread message count per conversation id. */
  unreadCounts: Record<string, number>;
  /** whether incoming/outgoing message sounds are muted. */
  soundMuted: boolean;
  /** last known Notification permission the user chose inside the app. */
  notificationsEnabled: boolean;

  setActiveConversation: (id: string | null) => void;
  setWindowFocused: (focused: boolean) => void;
  incrementUnread: (conversationId: string) => void;
  clearUnread: (conversationId: string) => void;
  totalUnread: () => number;
  toggleSound: () => void;
  setNotificationsEnabled: (enabled: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      activeConversationId: null,
      windowFocused: true,
      unreadCounts: {},
      soundMuted: false,
      notificationsEnabled: false,

      setActiveConversation: (id) => set({ activeConversationId: id }),
      setWindowFocused: (focused) => set({ windowFocused: focused }),

      incrementUnread: (conversationId) =>
        set((state) => ({
          unreadCounts: {
            ...state.unreadCounts,
            [conversationId]: (state.unreadCounts[conversationId] ?? 0) + 1,
          },
        })),

      clearUnread: (conversationId) =>
        set((state) => {
          if (!state.unreadCounts[conversationId]) return state;
          const next = { ...state.unreadCounts };
          delete next[conversationId];
          return { unreadCounts: next };
        }),

      totalUnread: () => Object.values(get().unreadCounts).reduce((a, b) => a + b, 0),

      toggleSound: () => set((state) => ({ soundMuted: !state.soundMuted })),
      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
    }),
    {
      name: "pulsechat-ui",
      partialize: (state) => ({
        unreadCounts: state.unreadCounts,
        soundMuted: state.soundMuted,
        notificationsEnabled: state.notificationsEnabled,
      }),
    }
  )
);

/** Selector hook: unread count for one conversation (re-renders only that row). */
export function useUnreadCount(conversationId: string) {
  return useUiStore((s) => s.unreadCounts[conversationId] ?? 0);
}

/** Selector hook: total unread across all conversations, for tab title / badges. */
export function useTotalUnread() {
  return useUiStore((s) => Object.values(s.unreadCounts).reduce((a, b) => a + b, 0));
}

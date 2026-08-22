"use client";

export type NotificationPermissionState = "granted" | "denied" | "default" | "unsupported";

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

/** Requests permission. Must be called from a user gesture (e.g. a toggle click). */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return "denied";
  }
}

interface ShowNotificationInput {
  title: string;
  body: string;
  tag: string;
  onClick?: () => void;
}

/**
 * Shows a native browser notification. Callers are responsible for deciding
 * *when* one is warranted (tab hidden, conversation not focused, etc.) —
 * this only handles permission + the actual API call, and dedupes via the
 * `tag` field so a rapid burst from the same conversation collapses into
 * one OS notification instead of spamming the notification center.
 */
export function showBrowserNotification({ title, body, tag, onClick }: ShowNotificationInput) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  try {
    const notification = new Notification(title, {
      body,
      tag,
      icon: "/icon.svg",
      silent: true, // the app plays its own synthesized sound
    });
    if (onClick) {
      notification.onclick = () => {
        window.focus();
        onClick();
        notification.close();
      };
    }
  } catch {
    // Some environments (e.g. insecure context, denied at OS level) throw
    // synchronously instead of rejecting — never let a notification failure
    // break the chat experience.
  }
}

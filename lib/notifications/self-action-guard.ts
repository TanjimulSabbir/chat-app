"use client";

/**
 * Group mutations (rename, add/remove member, promote admin, create) get an
 * immediate, name-specific toast from the mutation hook itself. The server
 * then echoes the same change back over `conversation:updated` to every
 * member — including the person who made it. Without this guard the actor
 * would see their own contextual toast *and* a second, generic one from the
 * realtime bridge for the identical change.
 *
 * `markSelfAction` is called right when a mutation succeeds locally;
 * `consumeSelfAction` is checked once by the bridge and clears the flag so
 * a *later*, unrelated update with the same reason still surfaces normally.
 */
const recentSelfActions = new Map<string, number>();
const WINDOW_MS = 6000;

function key(conversationId: string, reason: string) {
  return `${conversationId}:${reason}`;
}

export function markSelfAction(conversationId: string, reason: string) {
  recentSelfActions.set(key(conversationId, reason), Date.now());
}

export function consumeSelfAction(conversationId: string, reason: string): boolean {
  const k = key(conversationId, reason);
  const ts = recentSelfActions.get(k);
  if (ts === undefined) return false;
  recentSelfActions.delete(k);
  return Date.now() - ts < WINDOW_MS;
}

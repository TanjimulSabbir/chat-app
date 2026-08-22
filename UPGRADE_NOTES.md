# PulseChat — production upgrade notes

This documents the audit of the existing app and every change made on top
of it. The existing architecture (TanStack Query as the source of truth for
server state, Socket.io writing straight into that cache, cookie-based auth
+ middleware) was preserved as-is — everything below is additive or a
targeted fix, not a rewrite.

## ⚠️ Read this first: dependencies were not installed or built

This sandbox has **no network access** (`npm install` is blocked by an
egress policy) and the project ships without `node_modules`. That means:

- `package.json` versions were bumped by hand to versions I'm confident are
  mutually compatible, but **`npm install`, `npx tsc --noEmit`, and
  `next build` were never actually run** against this code.
- I did a careful manual review (import correctness, hook dependency
  arrays, event-listener cleanup, type shapes matching `lib/types.ts`) but
  you should treat this as a thorough, un-compiled patch, not a verified
  green build.

**Before deploying:**
```bash
npm install
npx tsc --noEmit
npm run build
```
Fix whatever that surfaces (I'd expect zero-to-small issues, but I can't
promise a first-try clean build without having run it myself).

I deliberately **did not** jump this to Next 15 / React 19. Both are stable
and would technically be "the latest," but this app's `middleware.ts`,
route handlers, and Radix component wrappers were written and only ever
tested against Next 14 / React 18, and a major-version bump is exactly the
kind of change that needs a real build + smoke test, which I can't do here.
I bumped everything else to the latest minor/patch within its existing
major version instead. If you want the Next 15 jump, do it locally where
you can verify it, then re-run this audit's realtime/notification code
through the new build.

## What was already good (kept as-is)

- Server state fully owned by TanStack Query; socket events write into the
  same cache via `setQueryData` so REST and realtime data can't disagree.
- `useInfiniteQuery` pagination against the documented cursor, with an
  explicit "Load earlier messages" control.
- Optimistic send with a separate `PendingMessage` type (never conflated
  with the wire `Message` shape), retry/dismiss on failure.
- `Conversation` modeled as a `DirectConversation | GroupConversation`
  union, narrowed on `.type` everywhere — no shared-shape assumptions.
- Cookie-backed auth readable by edge `middleware.ts` for route protection.
- Typed API client with normalized error codes and request timeouts.

## Real-time correctness

- **Fixed a real bug**: the original focus/blur listener pattern (added in
  this pass, then corrected) registered anonymous inline callbacks and
  tried to remove them by reference on cleanup — that never actually
  detaches a DOM listener. Rewritten with named, stable function refs.
- **`lib/socket/realtime-bridge.tsx`** (new): a single component mounted
  once at the provider root that owns every side effect that shouldn't
  live inside a per-conversation hook — unread counts, contextual toasts,
  browser notifications, message sounds, and reconnect resync. It listens
  to the *same* socket events the existing `use-messages.ts` /
  `use-conversations.ts` hooks already handle for cache writes, but only
  for side effects — removing it can't break message delivery or cache
  correctness, only the notification layer.
- **Event de-duplication**: a bounded `Set` of seen message ids (capped at
  500, oldest evicted) guards the notification pipeline against duplicate
  `message:new` emissions — independent of the existing `_id`-based dedupe
  already in the query-cache writers.
- **Reconnect / offline resync**: on socket reconnect (not just the first
  connect) and on the browser's `online` event, the bridge invalidates the
  conversations list and the currently-open conversation's messages, so a
  dropped connection doesn't leave stale data sitting in the cache waiting
  for the next unrelated refetch.
- **Self-action de-dup** (`lib/notifications/self-action-guard.ts`): group
  mutations (rename, add/remove member, promote admin, create) already
  show an immediate, name-specific toast from the mutation hook. The
  server echoes the same change back over `conversation:updated` to every
  member, including the actor — without this guard the actor would get
  their own contextual toast *and* a second, generic one from the bridge.
  A short-lived (6s) suppression window keyed by `conversationId:reason`
  fixes that without needing an actor field the API doesn't provide.
- **Optimistic conversation-list preview**: sending a message now updates
  the sidebar's `lastMessage`/`updatedAt` immediately after the REST call
  resolves, instead of waiting for the socket echo. The later echo is
  deduped by `_id` in the existing cache writer, so this never
  double-applies.

## Unread counts & conversation previews

- New `lib/store/ui-store.ts` (Zustand, `persist` middleware) tracks
  per-conversation unread counts, the currently-open conversation id, tab
  focus, and sound/notification preferences. Unread counts and the two
  preferences persist across reloads via `localStorage`; the active-
  conversation/focus fields are session-only (excluded via `partialize`).
- `ConversationItem` renders an unread badge and bolds the row when a
  conversation has unread messages and isn't the one currently open.
- `ChatPanel` clears a conversation's unread count when it's opened, and
  again if the tab regains focus while that conversation is still open (so
  a message that arrived while backgrounded doesn't leave a stale badge).
- The document `<title>` reflects total unread count (`(3) PulseChat — …`)
  so it's visible even when the tab isn't focused — no extra permission
  needed, unlike the favicon-badge approach.

## Message sounds

- `lib/notifications/sound.ts` synthesizes short tones with the Web Audio
  API instead of shipping an audio file — zero extra bytes, no licensing
  question, and it side-steps autoplay-policy failures that a hidden
  `<audio>` element with a real asset can hit. Distinct cues for incoming,
  outgoing, and reconnect events.
- Audio is unlocked on the first real pointer/keyboard interaction
  (browsers block sound until a user gesture); wired up once in the
  realtime bridge.
- A mute toggle lives in the sidebar header (persisted).

## Browser notifications

- `lib/notifications/browser-notify.ts` wraps the Notification API:
  permission-state read, an explicit request (must be called from a user
  gesture — wired to a toggle in the sidebar header, never auto-prompted
  on load), and a guarded `showBrowserNotification` that no-ops instead of
  throwing if permission isn't granted or the API is unsupported.
- Notifications only fire when `document.visibilityState !== "visible"`
  *and* the user has opted in — never while the tab is actually being
  looked at, and never before permission is explicitly granted.
- Notifications are tagged per-conversation (`message-{conversationId}`),
  so a burst of messages from the same chat collapses into one OS
  notification instead of stacking.

## Contextual toasts

`use-conversation-mutations.ts` was rewritten so every group action names
the person involved, using data the calling component already has (no
extra request):
- `"{name} added as admin"` (was: "Member promoted to admin")
- `"{name} removed from the group"` / `"You left the group"`
- `"{name} added to the group"` / `"{n} members added"`
- `"Group renamed to \"{name}\""`
- `"\"{name}\" created"` with a member-count description
- Remote members who didn't perform the action get a coarser toast from
  the realtime bridge (`"{group}" members updated`, `Added to "{group}"`)
  since the wire payload for `conversation:updated` doesn't include a
  diff or an actor id — only the resulting `Conversation`. Precision for
  the actor comes from the mutation hook; remote members get an honest,
  less specific notice rather than an invented one.
- Connection state gets its own toasts: "Back online — Synced your latest
  messages" on reconnect.

One item from the prompt's examples — **"Message deleted"** — has no
backing endpoint in `docs/API.md` (no `DELETE /messages/:id` is
documented, and the live API wasn't re-verified from this sandbox). I did
not fabricate a client-only "delete" that silently discards a message
without server confirmation, since that would show a false "deleted"
toast for something still sitting in the other participant's history.
Wire it in if/when the backend exposes the endpoint — `docs/API.md` and
`lib/api/messages.ts` are the two places to extend.

## Performance / data-fetching

- Search inputs (new DM, new group, add-to-group) are now debounced
  (`lib/hooks/use-debounced-value.ts`, 300ms) before hitting
  `useUserSearch`, cutting keystroke-per-request calls down to one per
  pause in typing.
- `useUserSearch` uses TanStack Query v5's `placeholderData: keepPreviousData`
  so the result list doesn't flash to a loading spinner on every
  character — the previous results stay visible until the new page lands.
- `QueryClient` defaults tightened: `gcTime` set explicitly (5 min),
  mutation retries disabled (a failed mutation should surface immediately,
  not silently retry and confuse the optimistic-UI state), and query
  retry logic now skips 4xx errors (auth/validation failures won't fix
  themselves on retry) while still retrying transient network failures.

## Accessibility

- `aria-current="true"` on the active conversation list item.
- `aria-label` on the message unread badge (announces "3 unread messages"
  rather than a bare "3").
- `aria-label` added to the message textarea.
- `role="status"` on the connection-state pill in the chat header.
- Existing Radix-based Dialog/Sheet/DropdownMenu primitives already handle
  focus trapping and keyboard nav — untouched.

## Dependencies

Bumped to the latest minor/patch within each package's existing major
version (see the caveat at the top of this document about not having run
an install to confirm). Added `zustand` (`^5.0.3`) as the only new
runtime dependency — deliberately not adding a second state library, a
UI kit, or an audio package; the sound cue is synthesized rather than
shipped as an asset specifically to avoid that dependency.

## Known gaps / explicitly out of scope

- **No read receipts or per-message delivery status from the server** —
  the documented API doesn't expose them, so unread counts are tracked
  entirely client-side (reset on open) rather than synced with a backend
  "read" state. If the API grows a read-receipt endpoint, `ui-store.ts`'s
  unread map is the natural place to reconcile against it.
- **No message delete/edit** — not in the documented API (see above).
- **Typing indicators** — not in the documented API; the original
  README's "what I'd improve" list already flagged this.
- Dependency versions are unverified against an actual install (see the
  top of this document).

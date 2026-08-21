# Chat App — Take-Home Submission (Part 1 scaffold)

## Tech stack
- Next.js 14 (App Router) + TypeScript
- TanStack Query — server-state caching, optimistic updates
- react-hook-form + zod — form + validation
- socket.io-client — real-time messages
- Zustand — reserved for lightweight client-only UI state (not yet wired up; add if a feature needs it)
- Tailwind CSS — styling

## Setup

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

`.env.local` needs:
```
NEXT_PUBLIC_API_BASE_URL=https://frontend-task-chatapp.onrender.com/api
NEXT_PUBLIC_SOCKET_URL=https://frontend-task-chatapp.onrender.com
```

## Structure

```
app/
  login/page.tsx              phone + name login (auto-registers new numbers)
  conversations/layout.tsx    persistent sidebar (list + new-chat) + auth guard
  conversations/page.tsx      empty state when nothing selected
  conversations/[id]/page.tsx chat panel — history, socket subscription, optimistic send
lib/
  api.ts                      typed fetch wrapper, one function per endpoint
  socket.ts                   Socket.io client singleton
  auth-context.tsx            token/user state, persisted to localStorage, re-verified via /auth/me
  types.ts                    shared domain types
  hooks/useAutoScroll.ts      pin-to-bottom-unless-reading-history scroll behavior
components/
  MessageList.tsx, SendMessageBox.tsx, ConversationList.tsx, NewConversationDialog.tsx, AuthGuard.tsx
```

## Status / what's left before this is submission-ready

- [ ] Confirm real response shapes against the live API (see `API_DOCUMENTATION.md` — several
      fields are marked TBD) and tighten `lib/types.ts` accordingly.
- [ ] Confirm the exact `/users/search` path/query param — it's referenced but not listed as an
      operation in the provided spec.
- [ ] Verify whether `POST /messages` also echoes `message:new` back to the sender (affects the
      de-dupe logic in `app/conversations/[id]/page.tsx`).
- [ ] Group management UI (rename, add/remove members, promote admin) — endpoints are wired in
      `lib/api.ts` but no UI calls them yet.
- [ ] Deploy to Vercel and add the live link here + in the submission email.
- [ ] Part 2 — landing page (separate app/route, separate deploy).
- [ ] Part 3 — write-up (below is a skeleton; fill in with real reasoning once built).

## Part 3 — Thought process (skeleton, fill in before submitting)

**Architecture / library choices**
- TanStack Query over hand-rolled fetch+useState for caching, retry, and because it plays well with
  merging real-time socket events into the same cache the REST call populated, instead of running
  two separate sources of truth for messages.
- Optimistic send + reconciliation-by-clientId rather than waiting for the socket round-trip, so
  sending feels instant even against Render's free-tier cold starts.
- (Add your own reasoning on any deviations you make while actually building this.)

**Design choices (Part 2)** — fill in once the landing page exists.

**AI tool usage** — be specific and honest: which tool, for what (scaffolding, this doc, debugging),
and what you rewrote or rejected.

**What I'd improve with more time** — e.g. pagination on message history, read receipts, typing
indicators, retry-on-failed-send UI beyond the current visual flag.

**Issues encountered with the given API** — document anything odd once you've actually hit the live
endpoints (see the TBDs in API_DOCUMENTATION.md as a starting checklist).

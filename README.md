# PulseChat

A real-time 1:1 and group messaging app built for the Frontend Developer
take-home assignment. Next.js App Router, TypeScript, Tailwind, shadcn-style
primitives, TanStack Query, and Socket.io.

**Live demo (Part 1 — app):** _add your deployed URL here_
**Live demo (Part 2 — landing page):** the landing page ships at `/landing`
in the same deployment — link straight to `<your-url>/landing`, or deploy it
separately if you'd rather submit two distinct URLs.

## Tech stack

- **Next.js 14 (App Router)** + TypeScript
- **Tailwind CSS** with a hand-rolled shadcn-style primitive set (`components/ui`) — no external UI package, so the design tokens in `app/globals.css` drive every component directly
- **TanStack Query** for all server state (conversations, messages, user search), with the socket layer writing straight into its cache so REST and real-time data never fight each other
- **Socket.io client** for live message delivery and conversation updates
- **Zustand** for small, ephemeral/persisted UI state that doesn't belong in the query cache — unread counts, active-conversation tracking, and sound/notification preferences (`lib/store/ui-store.ts`)
- **Zustand-free auth**: a small cookie-backed `AuthProvider` + Next.js `middleware.ts` for route protection (keeps the login/chat redirect logic server-verifiable instead of a client-only flash)

## Project structure

```
app/
  landing/          Part 2 — marketing/showcase page (server component)
  login/             phone + name sign-in
  chat/              the chat app (Part 1), server shell + client AppShell
  providers.tsx       QueryClientProvider, AuthProvider, SocketProvider, Toaster
components/
  ui/                shadcn-style primitives (button, dialog, sheet, ...)
  chat/               conversation list, chat panel, message list/bubble/input, group management
  landing/            hero, feature grid, workflow, CTA, nav, footer
  login/              login form
lib/
  api/                typed REST client (auth, conversations, messages, users)
  socket/             Socket.io provider + connection status
  hooks/              TanStack Query hooks + mutations, auto-scroll hook
  skeletons/           every loading skeleton, centralized here on purpose
  auth/               cookie session helpers + AuthProvider
  types.ts             API response contracts (see docs/API.md)
docs/API.md            Part 1's API documentation deliverable
middleware.ts           redirects unauthenticated users away from /chat
```

## Setup

```bash
npm install
cp .env.local.example .env.local   # defaults already point at the live task API
npm run dev
```

Open http://localhost:3000 — it redirects to `/landing`. Sign in at `/login`
with any phone number + name (new numbers register automatically) to reach
`/chat`.

```bash
npm run build && npm run start   # production build
```

## Deploying

Any Next.js host works (Vercel is the path of least resistance). Set the two
environment variables from `.env.local.example` in the host's dashboard —
they already default to the assignment's live API, so this step is only
required if that API's URL ever changes.

---

## Part 3 — thought process write-up

### Architecture & approach

I split state into three lanes that don't overlap: **server state**
(conversations, messages, user search) lives entirely in TanStack Query;
**real-time events** come in through a single `SocketProvider` and write
directly into that same Query cache via `setQueryData`, so a message
delivered over the socket and a message loaded over REST are
indistinguishable to the UI; **auth** is a small cookie-backed context
because it needs to be readable by `middleware.ts` for route protection
without shipping a server session store for a take-home. Sending a message
is optimistic: a `sending` bubble appears immediately, keyed by a client-
generated id. Since the spec doesn't document a `message:send` ack payload,
confirmation comes from the REST response only — the documented, reliable
contract — while the socket stays purely for receiving other participants'
messages in real time. The optimistic bubble is a separate `PendingMessage`
type rather than extra fields bolted onto `Message`, so the wire type stays
exactly what the API returns and the two never get confused.

Message history is paginated with `useInfiniteQuery` against the
documented `before`/`hasMore` cursor (`GET /conversations/:id/messages`) —
pages come back newest-first from the API and are flattened back into
chronological order for rendering, with a "Load earlier messages" control
at the top of the thread once `hasMore` is true.

I avoided pulling in the shadcn CLI or a component package and instead
hand-wrote the primitives I needed on top of Radix + `class-variance-
authority`. For a scoped app like this it kept the dependency surface
small and let the design tokens in `globals.css` (the amber/coral-on-
indigo palette) apply uniformly without fighting a pre-styled library.

### Design choices (Part 2)

The landing page's signature element — the animated bar "waveform" and the
looping demo chat panel — is meant to make the product's actual behavior
(instant, live message delivery) visible on the page itself rather than
describing it in a paragraph. Typography pairs Bricolage Grotesque (display)
with Inter (body) so headings read as intentional rather than a system-font
default. The three-step "how it works" section is numbered because it's a
real, ordered flow — sign in, find someone, talk — not decoration.

### AI tool usage

I used Claude (Anthropic) throughout this assignment: scaffolding the
Next.js project structure, drafting the API documentation in `docs/API.md`
from the given spec, generating first drafts of the UI primitives and chat
components, and iterating on the landing page's visual direction. I
reviewed and adjusted the generated code rather than taking it as-is —
in particular I fixed a Tailwind config syntax error it introduced
(an unquoted `pulse-bar` object key) by actually running `next build`
against the project rather than assuming the output compiled, and I made
the call myself on the app's information architecture (route structure,
what lives in TanStack Query vs. component state, the optimistic-send
reconciliation strategy) rather than accepting a first-pass suggestion.

### What I'd improve with more time

- Typing indicators and read receipts driven by real socket events, if the
  API exposes them (not in the current spec).
- Optimistic UI for group admin actions (rename/add/remove currently wait
  on the mutation to settle before updating the sheet).
- Component and hook-level tests (React Testing Library + msw for the API
  and a mocked socket).
- A retry/backoff queue for failed sends beyond the current manual
  "Retry"/"Dismiss" affordance on a failed bubble.

### Issues encountered, and how they were resolved

An earlier pass at this app was written against a guessed API shape rather
than the documented one, which meant `lib/types.ts` and the code consuming
it had drifted from `docs/API.md` in several concrete ways — none of it
cosmetic, all of it either a TypeScript compile error or a silent runtime
bug:

- `Message` carried invented fields (`senderId`, `senderName`, `status`,
  `clientId`, `conversationId`) that the API never returns; the real shape
  is `{ _id, conversation, sender, text, createdAt }`. Fixed by rewriting
  `lib/types.ts` to match the spec exactly and moving the optimistic-send
  bookkeeping into its own `PendingMessage` type instead of overloading
  `Message`.
- `GET /conversations` and `GET /conversations/:id/messages` return
  envelopes (`{ data: [...] }` and `{ messages, hasMore }`), but the API
  client typed them as bare arrays and ignored `hasMore`/`before` entirely
  — a long conversation would only ever show its first page. Fixed with a
  proper `useInfiniteQuery` against the documented cursor.
- Group conversations were assumed to share a `.members`/`.adminIds` shape
  with direct conversations; the real API gives direct chats a single
  `.participant` and groups `.participants`/`.admins`. Fixed by modeling
  `Conversation` as a `DirectConversation | GroupConversation` union and
  narrowing on `.type` everywhere it's read.
- `POST /conversations` (start a direct chat) returns a slimmer shape
  (`{ _id, participants, createdAt }`) than the list/detail `Conversation`
  type — no `type`, populated `participant`, or `updatedAt`. Rather than
  guess at the missing fields, the app refetches the conversation list on
  success and navigates using the returned `_id`.
- A conversation-list sort compared `new Date(b)` (the whole object)
  instead of `new Date(b.updatedAt)` — a real bug that would've thrown or
  sorted incorrectly at runtime. Fixed.
- Error handling assumed one specific `{ error: { message, code } }` body
  shape with no fallback, and no request timeout or network-failure
  handling. `lib/api/client.ts` now tolerates the documented
  `{ error: string, message? }` shape plus a couple of common alternates,
  classifies errors into stable codes (`UNAUTHORIZED`, `NOT_FOUND`,
  `NETWORK_ERROR`, `TIMEOUT`, …) instead of raw strings, and always surfaces
  a readable message even when the body doesn't parse.

`docs/API.md` is the spec as given and wasn't changed; `lib/types.ts` and
everything under `lib/api/` and `lib/hooks/` were brought back into line
with it. `npx tsc --noEmit` and `next build` both run clean.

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
generated id, and is reconciled with whichever arrives first — the socket
ack or the REST response — using that id.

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

- Typing indicators and read receipts driven by real socket events instead
  of just delivery status, if the API exposes them.
- Message pagination/infinite scroll for long conversation histories —
  currently the full history loads at once.
- Optimistic UI for group admin actions (rename/add/remove currently wait
  on the mutation to settle before updating the sheet).
- Component and hook-level tests (React Testing Library + msw for the API
  and a mocked socket).

### Issues encountered

I wasn't able to reach the live task API (`frontend-task-chatapp.onrender.com`)
from my working environment's network sandbox to inspect real response
payloads while building this, so `docs/API.md` and `lib/types.ts` reflect a
careful reading of the OpenAPI spec plus the shapes described in it, rather
than a live-verified contract. Before submitting, run the app against the
real API and confirm: the exact field names on `Conversation`/`Message`,
and the real path/params for the "Find other users" search (I assumed
`GET /users/search?q=`). If either differs, the fix is isolated to
`lib/types.ts` and the relevant file in `lib/api/`.

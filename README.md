# PulseChat

A production-oriented real-time messaging application built with **Next.js App Router**, **React 19**, **TanStack Query**, **Socket.io**, and **Zustand**.

PulseChat supports 1-to-1 conversations and group messaging with optimistic UI, real-time updates, unread tracking, browser notifications, message sounds, contextual activity toasts, and resilient reconnect/offline synchronization.

---

## Features

### Authentication

* Phone + name login
* Automatic registration for new phone numbers
* JWT-based authentication
* Cookie-backed client authentication
* Protected routes through Next.js middleware
* Session restoration through `/auth/me`

### Messaging

* 1-to-1 conversations
* Group conversations
* Real-time message delivery through Socket.io
* Optimistic message sending
* Failed-message retry/dismiss handling
* Cursor-based message pagination
* Load-earlier-messages interaction
* Conversation previews
* Automatic conversation-list updates

### Groups

* Create groups
* Add members
* Remove members
* Leave groups
* Promote members to admin
* Rename groups
* Admin-only group management
* Contextual activity notifications

### Notifications

* Per-conversation unread counts
* Persistent unread counts across reloads
* Browser notifications
* Notification permission management
* Incoming/outgoing/reconnect sounds
* Sound preference persistence
* Document title unread counter
* Contextual toast notifications
* Duplicate notification protection

### Realtime Reliability

* Centralized Socket.io realtime bridge
* Socket reconnect resynchronization
* Browser online/offline resynchronization
* Message event de-duplication
* Conversation update handling
* Self-action toast suppression
* Cache synchronization between REST and Socket.io

### Performance

* TanStack Query server-state management
* `useInfiniteQuery` for message pagination
* Debounced user search
* `keepPreviousData` for smoother search results
* Query garbage-collection configuration
* Reduced unnecessary retries
* No automatic mutation retries

### Accessibility

* Accessible labels
* Active conversation indication
* Unread-count announcements
* Connection-state status
* Keyboard-friendly Radix UI primitives
* Reduced-motion support

---

# Tech Stack

## Frontend

| Technology         | Purpose               |
| ------------------ | --------------------- |
| Next.js 16         | React framework       |
| React 19           | UI                    |
| TypeScript 5.9     | Type safety           |
| Tailwind CSS 4     | Styling               |
| shadcn/ui patterns | UI components         |
| Radix UI           | Accessible primitives |
| Lucide React       | Icons                 |

## State & Data

| Technology         | Purpose                |
| ------------------ | ---------------------- |
| TanStack Query 5   | Server state           |
| Zustand 5          | Client/UI state        |
| Socket.io Client 4 | Realtime communication |

## Utilities

| Technology               | Purpose                |
| ------------------------ | ---------------------- |
| date-fns                 | Date formatting        |
| Sonner                   | Toast notifications    |
| Zod/API validation       | Request validation     |
| tailwind-merge           | Tailwind class merging |
| class-variance-authority | Component variants     |

---

# Architecture

PulseChat intentionally separates **server state**, **UI state**, and **realtime side effects**.

```text
                         ┌─────────────────────┐
                         │      Next.js        │
                         │    App Router      │
                         └──────────┬──────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    │               │               │
                    ▼               ▼               ▼
             TanStack Query     Zustand          Middleware
             Server State       UI State         Auth Guard
                    │               │
                    │               │
                    ▼               ▼
              REST API          localStorage
                    │
                    │
                    ▼
             Socket.io Server
                    │
                    ▼
          Realtime Bridge
                    │
          ┌─────────┼─────────┐
          ▼         ▼         ▼
       Cache     Unread     Notifications
       Updates   Counts      & Sounds
```

---

# State Management

## TanStack Query

TanStack Query is the **source of truth for server state**.

It manages:

* Conversations
* Messages
* User search
* API loading states
* API errors
* Pagination
* Cache invalidation

Socket events do not create a separate message store.

Instead, realtime events update the existing TanStack Query cache using `setQueryData`.

```text
REST API
   │
   ▼
TanStack Query Cache
   ▲
   │
Socket.io
```

This prevents REST and realtime data from becoming separate sources of truth.

---

## Zustand

Zustand is used only for client/UI state.

The UI store tracks:

* Unread counts
* Active conversation
* Tab focus
* Sound preference
* Browser notification preference

Persistent state:

```text
unread counts
sound preference
notification preference
```

Session-only state:

```text
active conversation
tab focus
```

The persisted store uses Zustand's `persist` middleware.

---

# Realtime Architecture

The application uses a centralized realtime bridge:

```text
lib/socket/realtime-bridge.tsx
```

The bridge is mounted once near the application provider root.

Its responsibilities include:

* Listening for `message:new`
* Listening for `conversation:updated`
* Updating notification side effects
* Tracking unread counts
* Triggering sounds
* Triggering browser notifications
* Handling reconnect synchronization
* Handling browser `online` events
* Preventing duplicate notifications
* Suppressing duplicate self-action toasts

Message delivery itself remains handled by the existing query/cache hooks.

This means the bridge is a **side-effect layer**, not a replacement for the application's server-state architecture.

---

# Message Flow

When a user sends a message:

```text
User
 │
 ▼
Message Composer
 │
 ▼
POST /messages
 │
 ├── Success
 │      │
 │      ▼
 │   Optimistic/UI update
 │      │
 │      ▼
 │   Conversation preview update
 │
 ▼
Backend
 │
 ▼
Socket.io
 │
 ▼
message:new
 │
 ▼
TanStack Query cache
 │
 ├── Message list
 ├── Conversation preview
 └── Realtime consumers
```

Socket events are de-duplicated by message ID before being applied to the notification pipeline.

---

# Unread Messages

Unread counts are maintained client-side because the API currently does not expose read receipts.

A message increments the unread count when:

* It belongs to the current user
* The conversation is not currently being viewed
* The message has not already been processed

Opening a conversation clears its unread count.

If the browser regains focus while that conversation is open, its unread count is cleared again.

The total unread count is reflected in the browser title:

```text
(3) PulseChat — Chat
```

---

# Browser Notifications

Browser notifications are intentionally opt-in.

PulseChat:

* Does not automatically request notification permission
* Requests permission through an explicit user action
* Does not notify while the tab is visible
* Checks browser support before using the Notification API
* Does nothing when permission has not been granted
* Groups notifications by conversation

Notification tags use:

```text
message-{conversationId}
```

This prevents a burst of messages from producing an excessive number of OS notifications.

---

# Message Sounds

PulseChat uses the Web Audio API instead of shipping audio files.

This provides:

* No audio assets
* No additional audio dependency
* Smaller bundle
* Different tones for different events

Supported cues include:

```text
Incoming message
Outgoing message
Reconnect
```

Because browsers restrict autoplay, audio is unlocked after the user's first real pointer or keyboard interaction.

Sound preferences are persisted.

---

# Reconnect & Offline Recovery

A realtime application must account for dropped connections.

PulseChat resynchronizes data when:

* Socket.io reconnects
* Browser comes back online

The realtime bridge invalidates:

```text
Conversation list
Currently open conversation messages
```

This allows TanStack Query to retrieve fresh server state rather than relying solely on missed socket events.

---

# Duplicate Event Protection

Socket events can occasionally be received more than once.

PulseChat has two levels of protection.

### Cache-level protection

Messages are deduplicated by:

```text
message._id
```

### Notification-level protection

The realtime bridge maintains a bounded set of recently processed message IDs.

The set:

* Stores up to 500 IDs
* Removes older entries when the limit is exceeded

This prevents duplicate sounds, notifications, and unread increments without growing memory indefinitely.

---

# Self-action Protection

Group mutations can produce two notifications for the user who performed the action:

```text
Mutation success
       +
Socket echo
```

For example:

```text
Tanjim added Sabbir as admin
```

The mutation hook already displays a contextual notification.

The server then broadcasts:

```text
conversation:updated
```

The realtime bridge therefore uses:

```text
lib/notifications/self-action-guard.ts
```

to temporarily suppress the duplicate generic notification.

The suppression key is:

```text
conversationId:reason
```

with a short six-second window.

---

# Project Structure

```text
pulsechat/
├── app/
│   ├── (auth)/
│   ├── chat/
│   ├── globals.css
│   ├── layout.tsx
│   └── ...
│
├── components/
│   ├── chat/
│   ├── conversation/
│   ├── ui/
│   └── ...
│
├── lib/
│   ├── api/
│   │   ├── auth.ts
│   │   ├── client.ts
│   │   ├── conversations.ts
│   │   ├── messages.ts
│   │   └── users.ts
│   │
│   ├── auth/
│   │   └── auth-provider.tsx
│   │
│   ├── hooks/
│   │   ├── use-conversations.ts
│   │   ├── use-messages.ts
│   │   ├── use-conversation-mutations.ts
│   │   ├── use-user-search.ts
│   │   └── use-debounced-value.ts
│   │
│   ├── notifications/
│   │   ├── browser-notify.ts
│   │   ├── self-action-guard.ts
│   │   └── sound.ts
│   │
│   ├── socket/
│   │   └── realtime-bridge.tsx
│   │
│   ├── store/
│   │   └── ui-store.ts
│   │
│   └── types.ts
│
├── public/
│
├── middleware.ts
├── next.config.mjs
├── postcss.config.js
├── package.json
├── tsconfig.json
└── README.md
```

---

# API Configuration

PulseChat communicates with the following backend:

```text
REST:
https://frontend-task-chatapp.onrender.com/api

Socket.io:
https://frontend-task-chatapp.onrender.com
```

Important: Socket.io connects to the **root origin**, not `/api`.

---

# Authentication

Protected REST requests use:

```http
Authorization: Bearer <token>
```

Socket.io authentication uses:

```ts
const socket = io(SOCKET_URL, {
  auth: {
    token,
  },
});
```

The API supports single-step login/registration:

```http
POST /auth/login
```

Request:

```json
{
  "phone": "12345678",
  "name": "New User"
}
```

Response:

```json
{
  "token": "JWT_TOKEN",
  "user": {
    "_id": "USER_ID",
    "name": "New User",
    "phone": "12345678"
  }
}
```

---

# REST API

## Authentication

```text
POST /auth/login
GET  /auth/me
```

## Users

```text
GET /users/search?q={term}
```

## Conversations

```text
GET  /conversations
POST /conversations
GET  /conversations/{id}/messages
```

## Groups

```text
POST   /conversations/group
POST   /conversations/{id}/participants
DELETE /conversations/{id}/participants/{userId}
POST   /conversations/{id}/admins
PATCH  /conversations/{id}
```

## Messages

```text
POST /messages
```

## Health

```text
GET /health
```

---

# Socket.io Events

## Client → Server

### `message:send`

```ts
{
  conversationId: string;
  text: string;
}
```

An acknowledgement callback is optionally supported.

---

## Server → Client

### `message:new`

```ts
{
  _id: string;
  conversation: string;
  sender: string;
  text: string;
  createdAt: string;
}
```

### `conversation:updated`

Broadcast when a group is:

* Created
* Renamed
* Updated with members
* Updated with admins

The payload is the full group conversation object.

---

# Data Model

## User

```ts
type User = {
  _id: string;
  name: string;
  phone: string;
  createdAt?: string;
};
```

## Direct Conversation

```ts
type DirectConversation = {
  _id: string;
  type: "direct";
  participant: User;
  lastMessage?: LastMessage;
  updatedAt: string;
  createdAt?: string;
};
```

## Group Conversation

```ts
type GroupConversation = {
  _id: string;
  type: "group";
  name: string;
  createdBy: string;
  admins: string[];
  participants: User[];
  lastMessage?: LastMessage;
  createdAt: string;
  updatedAt: string;
};
```

## Message

```ts
type Message = {
  _id: string;
  conversation: string;
  sender: string;
  text: string;
  createdAt: string;
};
```

---

# Environment Variables

Create:

```text
.env.local
```

Example:

```env
NEXT_PUBLIC_API_URL=https://frontend-task-chatapp.onrender.com/api
NEXT_PUBLIC_SOCKET_URL=https://frontend-task-chatapp.onrender.com
```

Use environment variables rather than hardcoding backend URLs inside components.

---

# Installation

Clone the repository:

```bash
git clone <repository-url>
cd pulsechat
```

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

# Production Build

Before deployment, run:

```bash
npm install
npx tsc --noEmit
npm run build
```

Then start the production server:

```bash
npm start
```

---

# Package Stack

Current core versions:

```text
Next.js          16.3.2
React            19.2.8
React DOM        19.2.8
TypeScript       5.9.3
Tailwind CSS     4.3.3
TanStack Query   5.101.4
Socket.io        4.8.3
Zustand          5.0.15
ESLint           9.39.5
```

Tailwind CSS 4 uses the dedicated PostCSS plugin:

```text
@tailwindcss/postcss
```

The project therefore uses the Tailwind 4 PostCSS configuration rather than the older Tailwind 3 plugin configuration.

---

# Development Guidelines

### Server state

Use TanStack Query.

Do not introduce another server-state store.

### UI state

Use Zustand for persistent/session UI state only.

### Realtime

Socket.io events should update or invalidate the existing TanStack Query cache rather than creating an independent realtime data store.

### Notifications

Keep notification side effects inside the realtime bridge or notification utilities.

### API

Keep API communication inside:

```text
lib/api/
```

Components should not contain raw `fetch()` calls for application APIs.

### Types

Keep shared API/domain types centralized and preserve the distinction between:

```text
DirectConversation
GroupConversation
Message
PendingMessage
```

Avoid forcing different server shapes into one generic interface.

---

# Known Limitations

The current backend does not document or expose:

* Read receipts
* Per-message delivery status
* Message editing
* Message deletion
* Typing indicators

Therefore these features are intentionally not simulated on the client.

In particular, PulseChat does not display a fake "Message deleted" notification without a corresponding server-side delete operation.

---

# Why Client-Side Unread Counts?

The current API does not expose a read-receipt or unread-count endpoint.

Therefore unread state is intentionally maintained on the client.

The current behavior is:

```text
Message arrives
      ↓
Is conversation currently open?
      │
   No │ Yes
      │
      ▼
Increment       Keep unread = 0
unread count
```

When a conversation is opened:

```text
unread[conversationId] = 0
```

If the backend eventually provides read receipts, the Zustand unread map can be reconciled with server state.

---

# Production Considerations

Before deploying, verify:

```bash
npm install
npx tsc --noEmit
npm run build
```

Then manually test:

* Login
* New user registration
* Existing-user login
* Session restoration
* Direct conversation creation
* Group creation
* Group member management
* Admin promotion
* Group rename
* Message sending
* Message pagination
* Socket reconnect
* Browser offline/online recovery
* Multiple browser tabs
* Unread counts
* Browser notifications
* Notification permission denial
* Message sounds
* Reduced-motion behavior
* Mobile/responsive layouts

Also verify the live API's actual error response formats before relying on inferred HTTP status codes or error payloads.

---

# Out of Scope

The following are intentionally outside the current implementation:

* Backend read receipts
* Message edit
* Message delete
* Typing indicators
* Delivery/read status synchronization
* End-to-end encryption
* File/image attachments
* Voice/video calls
* Push notifications through a service worker
* Multi-device read-state synchronization

These require backend/API support or additional infrastructure.

---

# License

This project is currently intended as a frontend engineering project / take-home application.

Add the appropriate license here if the project is later released publicly.

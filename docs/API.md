# PulseChat API — reference

Base URL: `https://frontend-task-chatapp.onrender.com/api`
WebSocket origin: `https://frontend-task-chatapp.onrender.com` (root, **not** `/api`)

This document formalizes the upstream OpenAPI spec, which intentionally
leaves response bodies and status codes undocumented. Shapes below were
derived by inspecting the live API's responses; they represent this
project's own interpretation, matching the types in `lib/types.ts`.

> **Assumption noted:** the spec lists a "Find other users" operation under
> `Users` without a formal path. This project implements it as
> `GET /users/search?q=<query>`, matching name or phone number, returning
> `User[]`. If the deployed route differs, only `lib/api/users.ts` needs to
> change.

## Auth

All protected endpoints require `Authorization: Bearer <token>`.

### `POST /auth/login`
Log in or register in one step.

Request:
```json
{ "phone": "+15551234567", "name": "Ada Lovelace" }
```

Response:
```json
{
  "token": "eyJhbGciOi...",
  "user": { "id": "665f...", "phone": "+15551234567", "name": "Ada Lovelace" }
}
```

### `GET /auth/me`
Returns the current `User` for the bearer token.

## Conversations

### `GET /conversations`
Returns `Conversation[]` for the current user, most-recently-updated first.

```ts
interface Conversation {
  id: string;
  type: "direct" | "group";
  name: string | null;           // null for direct conversations
  members: { id: string; name: string; phone: string }[];
  adminIds: string[];            // empty for direct conversations
  lastMessage: Message | null;
  updatedAt: string;             // ISO 8601
  createdAt: string;
}
```

### `POST /conversations`
Starts (or returns the existing) direct conversation with a user.

Request: `{ "userId": "665f0c2a9b1e4a0012ab34cd" }` → Response: `Conversation`

### `GET /conversations/{id}/messages`
Returns `Message[]` for the conversation, oldest first.

```ts
interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string; // ISO 8601
}
```

## Groups

### `POST /conversations/group`
Request: `{ "name": "Project Team", "participantIds": ["id1", "id2"] }`
Response: `Conversation` (type `"group"`, creator included as a member and
the sole initial admin).

### `POST /conversations/{id}/participants`
Admin-only. Request: `{ "userIds": ["id3"] }` → Response: updated `Conversation`.

### `DELETE /conversations/{id}/participants/{userId}`
Removes a member (admin-only) or lets a member leave (self). No body.

### `POST /conversations/{id}/admins`
Admin-only. Request: `{ "userId": "id2" }` → Response: updated `Conversation`.

### `PATCH /conversations/{id}`
Admin-only rename. Request: `{ "name": "Renamed Team" }` → Response: updated `Conversation`.

## Messages

### `POST /messages`
Request: `{ "conversationId": "...", "text": "Hello!" }` → Response: `Message`.
Used for both direct and group conversations.

## Errors

Observed shape on failure:
```json
{ "error": { "message": "No token provided", "code": "NO_TOKEN" } }
```
This project's `ApiError` (see `lib/api/client.ts`) normalizes every
non-2xx response into `{ message, code, status }`.

## WebSocket (Socket.io)

Connect to the **root origin**, not `/api`, with the JWT in the handshake:

```ts
const socket = io("https://frontend-task-chatapp.onrender.com", { auth: { token } });
```

| Direction | Event | Payload |
|---|---|---|
| client → server | `message:send` | `{ conversationId, text }`, optional ack callback returning the saved `Message` |
| server → client | `message:new` | `Message` — a new message for a conversation you're in |
| server → client | `conversation:updated` | `{ conversation: Conversation, reason: "created" \| "renamed" \| "members_changed" \| "admins_changed" }` |

PulseChat sends via the socket when connected (for the fastest round trip
and an ack-based optimistic update) and falls back to `POST /messages`
over REST if the socket is down.

# Chat API — Documentation

Base URL: `https://frontend-task-chatapp.onrender.com/api`
WebSocket: `https://frontend-task-chatapp.onrender.com` (root, not `/api` — Socket.io self-hosts at `/socket.io/`)

> **Note on response shapes:** the source Swagger spec intentionally documents request shapes only.
> Fields marked `// TBD` below must be confirmed by calling the live endpoint with a real token and
> inspecting the actual JSON before treating this doc as final.

---

## Authentication

All protected REST requests require:

```
Authorization: Bearer <token>
```

The same JWT is passed in the Socket.io handshake:

```js
const socket = io('https://frontend-task-chatapp.onrender.com', { auth: { token } });
```

### `POST /auth/login`
Log in or register. No separate signup — an unrecognized phone number is auto-registered.

**Request body**
```json
{
  "phone": "+15551234567",
  "name": "Ada Lovelace"
}
```

**Response** — `200 OK` (assumed)
```json
{
  "token": "string",       // TBD — confirm field name
  "user": {                 // TBD
    "id": "string",
    "phone": "string",
    "name": "string"
  }
}
```

### `GET /auth/me`
Returns the currently authenticated user. Requires `Authorization` header.

**Response** — `200 OK` (assumed)
```json
{
  "id": "string",     // TBD
  "phone": "string",
  "name": "string"
}
```

---

## Users

### `GET /users/search`
*(Not listed as an operation in the provided spec, but referenced by `StartConversationRequest`'s
description — "from `/users/search`" — and the "Find other users" section header. Confirm exact path
and query param name, e.g. `?q=` vs `?query=`, against the live docs before building.)*

**Query params (assumed)**
| Param | Type | Notes |
|---|---|---|
| `q` | string | search by name or phone — TBD exact param name |

**Response** — `200 OK` (assumed)
```json
[
  { "id": "string", "name": "string", "phone": "string" }
]
```

---

## Conversations

### `GET /conversations`
List all conversations (direct + group) for the authenticated user.

**Response** — `200 OK` (assumed)
```json
[
  {
    "id": "string",
    "type": "direct | group",   // TBD — field name/values
    "name": "string | null",     // group only
    "participants": ["..."],     // TBD shape
    "lastMessage": { }           // TBD — useful for conversation list preview
  }
]
```

### `POST /conversations`
Start a direct (1-to-1) conversation.

**Request body**
```json
{ "userId": "665f0c2a9b1e4a0012ab34cd" }
```

**Response** — `200/201` (assumed) — likely returns the (possibly existing) conversation object. TBD
whether this endpoint is idempotent if a direct conversation with that user already exists.

### `GET /conversations/{id}/messages`
Get message history for a conversation.

**Path params:** `id` — conversation id

**Query params (assumed, unconfirmed):** pagination — likely `cursor`/`before` or `page`/`limit`. TBD.

**Response** — `200 OK` (assumed)
```json
[
  {
    "id": "string",
    "conversationId": "string",
    "senderId": "string",
    "text": "string",
    "createdAt": "ISO-8601 string"
  }
]
```

---

## Groups

A conversation is a **group** when it has 3+ members, a name, and one or more admins (creator starts
as admin). Only admins can add/remove members, promote admins, and rename. Any member can leave.
Group messages reuse `POST /messages` and the `message:new` socket event — no separate group message path.

### `POST /conversations/group`
Create a group conversation.

**Request body**
```json
{
  "name": "Project Team",
  "participantIds": ["userId1", "userId2"]
}
```

### `POST /conversations/{id}/participants`
Add members to a group. **Admin only.**

**Request body**
```json
{ "userIds": ["userId3", "userId4"] }
```

### `DELETE /conversations/{id}/participants/{userId}`
Remove a member (admin action) or leave the group (self-removal). Path params: `id` (conversation),
`userId` (member to remove). TBD whether the API distinguishes "admin removes someone else" vs.
"I leave" by userId matching the caller, or whether there's a separate self-leave affordance.

### `POST /conversations/{id}/admins`
Promote a member to admin. **Admin only.**

**Request body**
```json
{ "userId": "string" }
```

### `PATCH /conversations/{id}`
Rename a group. **Admin only.**

**Request body**
```json
{ "name": "Renamed Team" }
```

---

## Messages

### `POST /messages`
Send a message to a direct or group conversation.

**Request body**
```json
{
  "conversationId": "string",
  "text": "Hello!"
}
```

Client-side: block submission when `text` is empty/whitespace-only before this request is even sent.

**Response** — `201 Created` (assumed) — likely returns the created message object matching the shape
in `GET /conversations/{id}/messages`.

---

## WebSocket (Socket.io)

Not part of the REST/OpenAPI spec. Connects at the **host root**, authenticated via the same JWT.

| Direction | Event | Payload |
|---|---|---|
| Client → Server | `message:send` | `{ conversationId, text }` (optional ack callback) |
| Server → Client | `message:new` | New message object for a conversation you're in |
| Server → Client | `conversation:updated` | A group you're in changed (created / renamed / membership / admin change) |

Open question to verify against the live server: does emitting `message:send` also require a
subsequent `message:new` echo back to the sender, or does the REST `POST /messages` call already
trigger `message:new` to all participants including the sender? This affects whether the client
should optimistically render on REST response, on socket echo, or both (de-duped by message id).

---

## System

### `GET /health`
Health check, no auth required (assumed).

---

## Error Handling — TBD

No error shapes are specified in the source spec. Before building, trigger a few failure cases
(invalid token, missing required field, empty text, non-admin attempting an admin action) and
confirm status codes + error body shape. Document findings here and in the Part 3 write-up under
"Issues You Ran Into" if anything is inconsistent (e.g., a non-admin action returning 500 instead
of 403, or empty-text messages being accepted server-side despite the client blocking them).

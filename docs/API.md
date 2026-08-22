# Chat API Reference

**Base URL:** `https://frontend-task-chatapp.onrender.com/api`
**WebSocket URL:** `https://frontend-task-chatapp.onrender.com` (root origin, not `/api`)
**Auth:** Bearer JWT (`Authorization: Bearer <token>`) on every protected request, and in the Socket.io handshake `auth.token`.

---

## Data Models

### User
```ts
{
  _id: string;
  name: string;
  phone: string;
  createdAt?: string;   // ISO 8601, present on some endpoints
}
```

### Conversation (Direct)
```ts
{
  _id: string;
  type: "direct";
  participant: User;          // the OTHER user in the conversation
  lastMessage?: {
    text: string;
    sender: string;           // User._id
    createdAt: string;
  };
  updatedAt: string;
  createdAt?: string;
}
```

### Conversation (Group)
```ts
{
  _id: string;
  type: "group";
  name: string;
  createdBy: string;           // User._id
  admins: string[];            // User._id[]
  participants: User[];
  lastMessage?: {
    text: string;
    sender: string;
    createdAt: string;
  };
  createdAt: string;
  updatedAt: string;
}
```

### Message
```ts
{
  _id: string;
  conversation: string;  // Conversation._id
  sender: string;        // User._id
  text: string;
  createdAt: string;
}
```

### Auth Response
```ts
{
  token: string;   // JWT
  user: User;
}
```

> **Note on error responses:** the source spec does not define error schemas or status codes. Based on the `x-powered-by: Express` header and observed behavior, the API most likely follows conventional REST semantics (`400` validation, `401` missing/invalid token, `403` not an admin, `404` not found). Treat the shape below as a reasonable default and confirm against the live server:
> ```ts
> { "error": string, "message"?: string }
> ```

---

## Auth

### `POST /auth/login`
Log in or register in a single step. Registers a new account if the phone number is unseen; otherwise logs the existing user in.

**Auth required:** No

**Request body**
```json
{
  "phone": "12345678",
  "name": "New User"
}
```

**Response `200`**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "6a8861ace5d6aac9752292bc",
    "name": "New User",
    "phone": "12345678",
    "createdAt": "2026-08-21T14:33:16.281Z"
  }
}
```

---

### `GET /auth/me`
Returns the user for the current bearer token. Useful for restoring a session on app load.

**Auth required:** Yes

**Response `200`**
```json
{
  "_id": "6a8861ace5d6aac9752292bc",
  "name": "New User",
  "phone": "12345678",
  "createdAt": "2026-08-21T14:33:16.281Z"
}
```

---

## Users

### `GET /users/search?q={term}`
Search users by name or phone number.

**Auth required:** Yes

**Query params**
| Name | Type   | Required | Description                     |
|------|--------|----------|----------------------------------|
| `q`  | string | yes      | Search term — name or phone      |

**Response `200`**
```json
[
  { "_id": "6a88b145e5d6aac97524df48", "name": "qwe", "phone": "+98123123" },
  { "_id": "6a88b162e5d6aac97524e043", "name": "qwe", "phone": "+1029381023" }
]
```

---

## Conversations

### `GET /conversations`
List all conversations (direct and group) the current user belongs to.

**Auth required:** Yes

**Response `200`**
```json
{
  "data": [
    {
      "_id": "6a891543e5d6aac97526523b",
      "type": "direct",
      "participant": {
        "_id": "6a891412e5d6aac97526480f",
        "name": "Masud Rana",
        "phone": "01792833800"
      },
      "lastMessage": {
        "text": "Hey! I wanted to share an update...",
        "sender": "6a891412e5d6aac97526480f",
        "createdAt": "2026-08-22T03:19:47.574Z"
      },
      "updatedAt": "2026-08-22T03:19:47.810Z"
    },
    {
      "_id": "6a891472e5d6aac975264a4a",
      "type": "group",
      "name": "Test Project 1",
      "createdBy": "6a891412e5d6aac97526480f",
      "admins": ["6a891412e5d6aac97526480f"],
      "participants": [
        { "_id": "6a891412e5d6aac97526480f", "name": "Masud Rana", "phone": "01792833800" },
        { "_id": "6a8861ace5d6aac9752292bc", "name": "New User", "phone": "12345678" }
      ],
      "lastMessage": {
        "text": "Hey! I just wanted to check in...",
        "sender": "6a891412e5d6aac97526480f",
        "createdAt": "2026-08-22T03:17:55.832Z"
      },
      "updatedAt": "2026-08-22T03:17:56.066Z"
    }
  ]
}
```
> A conversation with no messages yet returns `"lastMessage": {}`.

---

### `POST /conversations`
Start (or reopen) a 1-to-1 conversation with another user. Idempotent — calling it again with the same `userId` returns the existing conversation.

**Auth required:** Yes

**Request body**
```json
{ "userId": "6a8861ace5d6aac9752292bc" }
```

**Response `200`**
```json
{
  "_id": "6a88a1f1e5d6aac975245638",
  "participants": ["6a88986ce5d6aac9752408ec", "6a8861ace5d6aac9752292bc"],
  "createdAt": "2026-08-21T19:07:29.751Z"
}
```

---

### `GET /conversations/{id}/messages`
Paginated message history for a conversation, newest-first with a cursor for loading older pages.

**Auth required:** Yes

**Path params**
| Name | Type   | Description        |
|------|--------|----------------------|
| `id` | string | Conversation id     |

**Query params**
| Name     | Type    | Required | Description                                  |
|----------|---------|----------|-----------------------------------------------|
| `limit`  | integer | no       | Max messages per page (e.g. `20`)             |
| `before` | string  | no       | Cursor: return messages before this message id |

**Response `200`**
```json
{
  "messages": [
    {
      "_id": "6a89482ae5d6aac975286f3c",
      "conversation": "6a8946bae5d6aac975285b6d",
      "sender": "6a8861ace5d6aac9752292bc",
      "text": "Hello! This is new message",
      "createdAt": "2026-08-22T06:56:42.488Z"
    }
  ],
  "hasMore": false
}
```

---

## Groups

### `POST /conversations/group`
Create a group conversation. The creator is automatically the first admin.

**Auth required:** Yes

**Request body**
```json
{
  "name": "Project Team",
  "participantIds": [
    "6a8861ace5d6aac9752292bc",
    "6a88bc02e5d6aac975252d16",
    "6a882c77e5d6aac97521e78f"
  ]
}
```

**Response `201`**
```json
{
  "_id": "6a8946bae5d6aac975285b6d",
  "type": "group",
  "name": "Project Team",
  "createdBy": "6a8861ace5d6aac9752292bc",
  "admins": ["6a8861ace5d6aac9752292bc"],
  "participants": [
    { "_id": "6a8861ace5d6aac9752292bc", "name": "New User", "phone": "12345678" },
    { "_id": "6a88bc02e5d6aac975252d16", "name": "qw dqkw dqmwd", "phone": "+0971029547019284" },
    { "_id": "6a882c77e5d6aac97521e78f", "name": "Random Number", "phone": "01784722435" }
  ],
  "createdAt": "2026-08-22T06:50:34.669Z",
  "updatedAt": "2026-08-22T06:50:34.669Z"
}
```

---

### `POST /conversations/{id}/participants`
Add one or more members to a group. **Admins only.**

**Auth required:** Yes

**Path params:** `id` — group id

**Request body**
```json
{ "userIds": ["6a88b6c3e5d6aac9752509bb"] }
```

**Response `200`** — full updated group object (same shape as create-group response), `participants` now includes the new member(s).

---

### `DELETE /conversations/{id}/participants/{userId}`
Remove a member from a group, or leave the group yourself (pass your own id). **Admins only** for removing *others*; any member may remove themself.

**Auth required:** Yes

**Path params**
| Name     | Type   | Description                          |
|----------|--------|----------------------------------------|
| `id`     | string | Group id                              |
| `userId` | string | Member to remove (own id = leave)     |

**Response `200`** — full updated group object with that member removed from `participants`.

---

### `POST /conversations/{id}/admins`
Promote an existing group member to admin. **Admins only.**

**Auth required:** Yes

**Path params:** `id` — group id

**Request body**
```json
{ "userId": "6a88b6c3e5d6aac9752509bb" }
```

**Response `200`** — full updated group object, `admins` now includes the promoted user.

---

### `PATCH /conversations/{id}`
Rename a group. **Admins only.**

**Auth required:** Yes

**Path params:** `id` — group id

**Request body**
```json
{ "name": "Front-end Engineer" }
```

**Response `200`** — full updated group object with the new `name` and bumped `updatedAt`.

---

## Messages

### `POST /messages`
Send a message to a conversation (direct or group). Delivered in real time to other participants via the `message:new` socket event — REST and socket are two ways to *send*, not duplicate channels.

**Auth required:** Yes

**Request body**
```json
{
  "conversationId": "6a8946bae5d6aac975285b6d",
  "text": "Hello! This is new message"
}
```

**Response `200`**
```json
{
  "_id": "6a89482ae5d6aac975286f3c",
  "conversation": "6a8946bae5d6aac975285b6d",
  "sender": "6a8861ace5d6aac9752292bc",
  "text": "Hello! This is new message",
  "createdAt": "2026-08-22T06:56:42.488Z"
}
```

---

## System

### `GET /health`
Health check endpoint. No documented request/response shape — used for uptime/liveness checks.

**Auth required:** No

---

## WebSocket (Socket.io)

Not part of the REST/OpenAPI surface. Connect to the **root origin**, not `/api`:

```js
const socket = io('https://frontend-task-chatapp.onrender.com', {
  auth: { token }
});
```

An invalid or missing token is rejected at handshake.

### Client → Server

| Event           | Payload                                | Notes                          |
|-----------------|------------------------------------------|----------------------------------|
| `message:send`  | `{ conversationId: string, text: string }` | Optional ack callback supported |

### Server → Client

| Event                 | Payload                    | Fired when                                                        |
|------------------------|-----------------------------|--------------------------------------------------------------------|
| `message:new`         | `Message`                  | A new message arrives in any conversation you're part of          |
| `conversation:updated`| `Conversation` (group)     | A group you're in is created, renamed, or has members/admins changed |

---

## Conventions & Assumptions

- All timestamps are ISO 8601 UTC strings.
- Groups require **3+ members**; 1-to-1 chats use `type: "direct"`.
- Only the creator is admin by default on group creation; admin-gated actions (`add/remove members`, `promote`, `rename`) return the **full updated conversation object**, which is convenient for directly replacing client-side state without a refetch.
- The spec deliberately omits status codes and error bodies — the codes/shapes noted above are inferred, not guaranteed. Verify directly against the live deployment before relying on them in production.
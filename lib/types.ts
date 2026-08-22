// Types mirror docs/API.md exactly. Keep this file in sync with the spec —
// every other module in the app should import shapes from here rather than
// redeclaring them, so a spec change only has to be made in one place.

export interface User {
  _id: string;
  name: string;
  phone: string;
  createdAt?: string;
}

/** The user objects embedded in a group's `participants` array. */
export type ConversationMember = User;

export type ConversationType = "direct" | "group";

/**
 * `lastMessage` is `{}` on a conversation that has no messages yet (per the
 * spec's note), so every field is optional rather than assuming presence.
 */
export interface LastMessage {
  text?: string;
  sender?: string;
  createdAt?: string;
}

export interface DirectConversation {
  _id: string;
  type: "direct";
  participant: User;
  lastMessage?: LastMessage;
  updatedAt: string;
  createdAt?: string;
}

export interface GroupConversation {
  _id: string;
  type: "group";
  name: string;
  createdBy: string;
  admins: string[];
  participants: ConversationMember[];
  lastMessage?: LastMessage;
  createdAt: string;
  updatedAt: string;
}

export type Conversation = DirectConversation | GroupConversation;

/**
 * The response from `POST /conversations` (start/reopen a direct chat) is
 * documented as a slimmer shape than the list/`Conversation` type — it's
 * missing `type`, the populated `participant`, and `updatedAt`. Treat it as
 * only good for grabbing the new `_id`; refetch the list for display data.
 */
export interface StartConversationResponse {
  _id: string;
  participants: string[];
  createdAt: string;
}

export interface Message {
  _id: string;
  conversation: string;
  sender: string;
  text: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ConversationsListResponse {
  data: Conversation[];
}

export interface MessagesPageResponse {
  messages: Message[];
  hasMore: boolean;
}

/**
 * The spec doesn't define an error schema; it guesses `{ error, message? }`
 * based on the Express fingerprint. apiFetch() also tolerates a couple of
 * other common shapes (see lib/api/client.ts) so a mismatch here doesn't
 * turn into "[object Object]" in the UI.
 */
export interface ApiErrorBody {
  error?: string | { message?: string; code?: string };
  message?: string;
}

/**
 * Per the spec, `conversation:updated` fires with the group `Conversation`
 * object directly (not wrapped in an envelope).
 */
export type ConversationUpdatedPayload = GroupConversation;

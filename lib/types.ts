export interface User {
  _id: string;
  phone: string;
  name: string;
  createdAt?: string;
}

export type ConversationType = "direct" | "group";

export interface ConversationMember {
  _id: string;
  name: string;
  phone: string;
}

export interface StartConversation {
  _id: string;
  participants: string[];
  createdAt: string;
}
export interface ChatConversation {
  _id: string;
  type: ConversationType;
  lastMessage: {
    text: string;
    sender: string;
    createdAt: string;
  };
  updatedAt: string;
  participant: {
    _id: string;
    name: string;
    phone: string;
  };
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

export interface ApiErrorBody {
  error: {
    message: string;
    code: string;
  };
}

export interface ConversationUpdatedPayload {
  conversation: StartConversation;
  reason: "created" | "renamed" | "members_changed" | "admins_changed";
}

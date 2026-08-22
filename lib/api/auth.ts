import { apiFetch } from "@/lib/api/client";
import type { AuthResponse, User } from "@/lib/types";

export function login(input: { phone: string; name: string }) {
  return apiFetch<AuthResponse>("/auth/login", { method: "POST", body: input });
}

export function getMe(token: string) {
  return apiFetch<User>("/auth/me", { token });
}

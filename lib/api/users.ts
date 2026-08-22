import { apiFetch } from "@/lib/api/client";
import type { User } from "@/lib/types";

export function searchUsers(token: string, query: string) {
  const params = new URLSearchParams({ q: query });
  return apiFetch<User[]>(`/users/search?${params.toString()}`, { token });
}

"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { searchUsers } from "@/lib/api/users";
import { useAuth } from "@/lib/auth/auth-provider";

export function useUserSearch(query: string) {
  const { token } = useAuth();
  const trimmed = query.trim();

  return useQuery({
    queryKey: ["users", "search", trimmed],
    queryFn: () => searchUsers(token as string, trimmed),
    enabled: !!token && trimmed.length > 0,
    staleTime: 5_000,
    // Keep the previous result list visible while a new keystroke's request
    // is in flight instead of flashing a loading spinner on every character.
    placeholderData: keepPreviousData,
  });
}

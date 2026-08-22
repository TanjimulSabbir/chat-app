"use client";

import type { User } from "@/lib/types";

const TOKEN_COOKIE = "pc_token";
const USER_COOKIE = "pc_user";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${MAX_AGE}; SameSite=Lax`;
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]!) : null;
}

function clearCookie(name: string) {
  document.cookie = `${name}=; path=/; max-age=0`;
}

export function saveSession(token: string, user: User) {
  setCookie(TOKEN_COOKIE, token);
  setCookie(USER_COOKIE, JSON.stringify(user));
}

export function readSession(): { token: string; user: User } | null {
  const token = getCookie(TOKEN_COOKIE);
  const rawUser = getCookie(USER_COOKIE);
  if (!token || !rawUser) return null;
  try {
    return { token, user: JSON.parse(rawUser) as User };
  } catch {
    return null;
  }
}

export function clearSession() {
  clearCookie(TOKEN_COOKIE);
  clearCookie(USER_COOKIE);
}

export const SESSION_COOKIE_NAME = TOKEN_COOKIE;

"use client";

import { useSyncExternalStore } from "react";

const FAVORITES_KEY = "wieners_tools_favorites_v1";
const RECENTS_KEY = "wieners_tools_recents_v1";
const CONSENT_KEY = "wieners_tools_cookie_choice_v1";
const CHANGE_EVENT = "ws:user-tools";
const MAX_RECENTS = 12;
const EMPTY: string[] = [];

const cache = new Map<string, { raw: string | null; value: string[] }>();

function read(key: string): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return EMPTY;
  }
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.value;
  let value: string[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) value = parsed.filter((item): item is string => typeof item === "string");
  } catch {
    value = EMPTY;
  }
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, value: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useFavorites() {
  return useSyncExternalStore(subscribe, () => read(FAVORITES_KEY), () => EMPTY);
}

export function useRecents() {
  return useSyncExternalStore(subscribe, () => read(RECENTS_KEY), () => EMPTY);
}

export function toggleFavorite(slug: string) {
  const current = read(FAVORITES_KEY);
  write(FAVORITES_KEY, current.includes(slug) ? current.filter((item) => item !== slug) : [slug, ...current]);
}

function recentsAllowed() {
  try {
    return window.localStorage.getItem(CONSENT_KEY) !== "necessary";
  } catch {
    return false;
  }
}

export function recordRecent(slug: string) {
  if (!recentsAllowed()) return;
  const current = read(RECENTS_KEY);
  write(RECENTS_KEY, [slug, ...current.filter((item) => item !== slug)].slice(0, MAX_RECENTS));
}

export function clearRecents() {
  write(RECENTS_KEY, []);
}

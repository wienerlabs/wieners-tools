"use client";

import { useEffect, useState } from "react";
import type { SearchIndex } from "@/lib/tools/search-index";

const pending = new Map<string, Promise<SearchIndex | null>>();

export function loadSearchIndex(locale: string): Promise<SearchIndex | null> {
  const known = pending.get(locale);
  if (known) return known;
  const request = fetch(`/${locale}/search.json`)
    .then((response) => (response.ok ? (response.json() as Promise<SearchIndex>) : null))
    .catch(() => null)
    .then((data) => {
      if (!data) pending.delete(locale);
      return data;
    });
  pending.set(locale, request);
  return request;
}

export function useSearchIndex(locale: string, enabled: boolean) {
  const [index, setIndex] = useState<SearchIndex | null>(null);
  useEffect(() => {
    if (!enabled || index) return;
    let alive = true;
    loadSearchIndex(locale).then((data) => {
      if (alive && data) setIndex(data);
    });
    return () => {
      alive = false;
    };
  }, [locale, enabled, index]);
  return index;
}

"use client";

import { useEffect } from "react";
import { Star } from "lucide-react";
import { recordRecent, toggleFavorite, useFavorites } from "@/lib/user-tools";

export function ToolActions({ slug, labels }: { slug: string; labels: { add: string; remove: string } }) {
  const favorites = useFavorites();
  const saved = favorites.includes(slug);

  useEffect(() => {
    recordRecent(slug);
  }, [slug]);

  return (
    <button type="button" className="ws-fav" aria-pressed={saved} onClick={() => toggleFavorite(slug)}>
      <Star size={15} strokeWidth={1.8} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
      <span>{saved ? labels.remove : labels.add}</span>
    </button>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { History, Search, Star, X } from "lucide-react";
import { normalizeSearch } from "@/lib/search";
import { clearRecents, useFavorites, useRecents } from "@/lib/user-tools";

type ExplorerCategory = { id: string; name: string; count: number };
type ExplorerTool = { slug: string; category: string; text: string; name: string; rank: number };

type ToolExplorerProps = {
  locale: string;
  categories: ExplorerCategory[];
  tools: ExplorerTool[];
  compactLimit: number;
  labels: { search: string; all: string; empty: string; favorites: string; recents: string; clearRecents: string };
  children: React.ReactNode;
};

const CATEGORY_EVENT = "ws:category";

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  window.addEventListener(CATEGORY_EVENT, callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener(CATEGORY_EVENT, callback);
  };
}

function readHash() {
  return window.location.hash.slice(1);
}

function Shelf({
  icon,
  title,
  slugs,
  names,
  locale,
  action
}: {
  icon: React.ReactNode;
  title: string;
  slugs: string[];
  names: Map<string, string>;
  locale: string;
  action?: React.ReactNode;
}) {
  const known = slugs.filter((slug) => names.has(slug));
  if (known.length === 0) return null;
  return (
    <div className="ws-shelf">
      <p className="ws-shelf-title">
        {icon}
        {title}
      </p>
      <ul>
        {known.map((slug) => (
          <li key={slug}>
            <Link href={`/${locale}/tools/${slug}/`}>{names.get(slug)}</Link>
          </li>
        ))}
      </ul>
      {action}
    </div>
  );
}

export function ToolExplorer({ locale, categories, tools, compactLimit, labels, children }: ToolExplorerProps) {
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const hash = useSyncExternalStore(subscribe, readHash, () => "");
  const active = categories.some((category) => category.id === hash) ? hash : "all";
  const favorites = useFavorites();
  const recents = useRecents();
  const names = useMemo(() => new Map(tools.map((tool) => [tool.slug, tool.name])), [tools]);
  const compact = active === "all" && query.trim() === "";

  const matching = useMemo(() => {
    const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
    return tools
      .filter((tool) => active === "all" || tool.category === active)
      .filter((tool) => terms.every((term) => tool.text.includes(term)));
  }, [tools, query, active]);

  const visible = useMemo(
    () => new Set(matching.filter((tool) => !compact || tool.rank < compactLimit).map((tool) => tool.slug)),
    [matching, compact, compactLimit]
  );

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.querySelectorAll<HTMLElement>("[data-slug]").forEach((item) => {
      item.hidden = !visible.has(item.dataset.slug ?? "");
    });
    list.querySelectorAll<HTMLElement>("[data-category]").forEach((section) => {
      section.hidden = !section.querySelector("[data-slug]:not([hidden])");
    });
  }, [visible]);

  useEffect(() => {
    const reveal = () => {
      if (categories.some((category) => category.id === readHash())) rootRef.current?.scrollIntoView({ block: "start" });
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [categories]);

  const choose = (id: string) => {
    const url = id === "all" ? window.location.pathname + window.location.search : `#${id}`;
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event(CATEGORY_EVENT));
    const top = rootRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) rootRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div ref={rootRef} id="tools" className="ws-explorer" data-compact={compact ? "true" : "false"}>
      <div className="ws-shelves">
        <Shelf
          icon={<Star size={14} strokeWidth={1.8} aria-hidden="true" />}
          title={labels.favorites}
          slugs={favorites}
          names={names}
          locale={locale}
        />
        <Shelf
          icon={<History size={14} strokeWidth={1.8} aria-hidden="true" />}
          title={labels.recents}
          slugs={recents.slice(0, 8)}
          names={names}
          locale={locale}
          action={
            <button type="button" className="ws-shelf-clear" onClick={clearRecents} aria-label={labels.clearRecents} title={labels.clearRecents}>
              <X size={13} aria-hidden="true" />
            </button>
          }
        />
      </div>

      <div className="ws-explorer-bar">
        <label className="ws-search">
          <Search size={18} strokeWidth={1.6} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.search}
            aria-label={labels.search}
            autoComplete="off"
            spellCheck={false}
          />
          <span className="ws-search-count" aria-live="polite">
            {matching.length}/{tools.length}
          </span>
        </label>

        <div className="ws-chips">
          <button type="button" className="ws-chip-filter" aria-pressed={active === "all"} onClick={() => choose("all")}>
            {labels.all}
            <span>{tools.length}</span>
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className="ws-chip-filter"
              aria-pressed={active === category.id}
              onClick={() => choose(category.id)}
            >
              {category.name}
              <span>{category.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div ref={listRef} className="ws-explorer-list">
        {children}
      </div>

      {matching.length === 0 ? <p className="ws-explorer-empty">{labels.empty}</p> : null}
    </div>
  );
}

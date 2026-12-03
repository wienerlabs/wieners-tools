"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { History, Search, Star, X } from "lucide-react";
import { normalizeSearch } from "@/lib/search";
import { useSearchIndex } from "@/lib/search-client";
import { clearRecents, useFavorites, useRecents } from "@/lib/user-tools";

type ExplorerCategory = { id: string; name: string; count: number };

type ToolExplorerProps = {
  locale: string;
  categories: ExplorerCategory[];
  active: string;
  total: number;
  shown: string[];
  labels: {
    search: string;
    all: string;
    empty: string;
    favorites: string;
    recents: string;
    clearRecents: string;
    moreMatches: string;
    categories: string;
  };
  children: React.ReactNode;
};

const MORE_LIMIT = 60;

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

export function ToolExplorer({ locale, categories, active, total, shown, labels, children }: ToolExplorerProps) {
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const favorites = useFavorites();
  const recents = useRecents();
  const searching = query.trim() !== "";
  const index = useSearchIndex(locale, searching || favorites.length > 0 || recents.length > 0);
  const names = useMemo(() => new Map((index?.tools ?? []).map((tool) => [tool.s, tool.n])), [index]);
  const shownSet = useMemo(() => new Set(shown), [shown]);

  const matches = useMemo(() => {
    if (!searching || !index) return null;
    const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
    return index.tools.filter((tool) => terms.every((term) => tool.k.includes(term)));
  }, [index, query, searching]);

  const visible = useMemo(() => (matches ? new Set(matches.map((tool) => tool.s)) : null), [matches]);
  const extra = useMemo(() => (matches ?? []).filter((tool) => !shownSet.has(tool.s)), [matches, shownSet]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.querySelectorAll<HTMLElement>("[data-slug]").forEach((item) => {
      item.hidden = visible !== null && !visible.has(item.dataset.slug ?? "");
    });
    list.querySelectorAll<HTMLElement>("[data-section]").forEach((section) => {
      section.hidden = visible !== null && !section.querySelector("[data-slug]:not([hidden])");
    });
  }, [visible]);

  return (
    <div id="tools" className="ws-explorer">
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
            {matches ? `${matches.length}/${index?.tools.length ?? total}` : total}
          </span>
        </label>

        <nav className="ws-chips" aria-label={labels.categories}>
          <Link href={`/${locale}/`} className="ws-chip-filter" aria-current={active === "all" ? "page" : undefined}>
            {labels.all}
            <span>{total}</span>
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/${locale}/category/${category.id}/`}
              className="ws-chip-filter"
              aria-current={active === category.id ? "page" : undefined}
            >
              {category.name}
              <span>{category.count}</span>
            </Link>
          ))}
        </nav>
      </div>

      <div ref={listRef} className="ws-explorer-list">
        {children}
      </div>

      {extra.length > 0 ? (
        <section className="ws-more-matches" aria-label={labels.moreMatches}>
          <h2>{labels.moreMatches}</h2>
          <ul>
            {extra.slice(0, MORE_LIMIT).map((tool) => (
              <li key={tool.s}>
                <Link href={`/${locale}/tools/${tool.s}/`}>
                  <strong>{tool.n}</strong>
                  <span>{tool.d}</span>
                  <em>{tool.c}</em>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {matches && matches.length === 0 ? <p className="ws-explorer-empty">{labels.empty}</p> : null}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, FileText, Search, Star, History, Wrench } from "lucide-react";
import { normalizeSearch } from "@/lib/search";
import { useFavorites, useRecents } from "@/lib/user-tools";
import type { SearchIndex } from "@/lib/tools/search-index";

export const PALETTE_EVENT = "ws:palette";

type PaletteLabels = {
  placeholder: string;
  empty: string;
  tools: string;
  pages: string;
  favorites: string;
  recents: string;
  hintNavigate: string;
  hintOpen: string;
  hintClose: string;
};

type Item = { id: string; group: "favorites" | "recents" | "tools" | "pages"; title: string; detail: string; meta?: string; href: string };

const MAX_TOOLS = 40;

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

function score(name: string, haystack: string, terms: string[], query: string) {
  if (!terms.every((term) => haystack.includes(term))) return -1;
  const normalizedName = normalizeSearch(name);
  if (normalizedName.startsWith(query)) return 3;
  if (normalizedName.includes(query)) return 2;
  return terms.every((term) => normalizedName.includes(term)) ? 1.5 : 1;
}

export function CommandPalette({ locale, labels }: { locale: string; labels: PaletteLabels }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const loading = useRef(false);
  const favorites = useFavorites();
  const recents = useRecents();
  const listId = useId();

  const load = useCallback(() => {
    if (loading.current) return;
    loading.current = true;
    fetch(`/${locale}/search.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: SearchIndex | null) => {
        if (data) setIndex(data);
        else loading.current = false;
      })
      .catch(() => {
        loading.current = false;
      });
  }, [locale]);

  const show = useCallback(() => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery("");
    setActive(0);
    setOpen(true);
    load();
  }, [load]);

  const hide = useCallback(() => {
    setOpen(false);
    returnFocus.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) hide();
        else show();
      } else if (event.key === "/" && !open && !isTyping(event.target)) {
        event.preventDefault();
        show();
      }
    };
    const onOpen = () => show();
    window.addEventListener("keydown", onKey);
    window.addEventListener(PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(PALETTE_EVENT, onOpen);
    };
  }, [open, show, hide]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const items = useMemo<Item[]>(() => {
    if (!index) return [];
    const bySlug = new Map(index.tools.map((tool) => [tool.s, tool]));
    const toItem = (group: Item["group"], slug: string): Item | null => {
      const tool = bySlug.get(slug);
      return tool ? { id: `${group}-${slug}`, group, title: tool.n, detail: tool.d, meta: tool.c, href: `/${locale}/tools/${slug}/` } : null;
    };
    const normalized = normalizeSearch(query.trim());
    if (!normalized) {
      const pinned = favorites.map((slug) => toItem("favorites", slug)).filter((item): item is Item => item !== null);
      const recent = recents
        .filter((slug) => !favorites.includes(slug))
        .slice(0, 6)
        .map((slug) => toItem("recents", slug))
        .filter((item): item is Item => item !== null);
      const pages = index.pages.map((page) => ({ id: `pages-${page.h}`, group: "pages" as const, title: page.n, detail: page.d, href: page.h }));
      return [...pinned, ...recent, ...pages];
    }
    const terms = normalized.split(/\s+/).filter(Boolean);
    const matchedTools = index.tools
      .map((tool) => ({ tool, rank: score(tool.n, tool.k, terms, normalized) }))
      .filter((entry) => entry.rank >= 0)
      .sort((a, b) => b.rank - a.rank || a.tool.n.localeCompare(b.tool.n))
      .slice(0, MAX_TOOLS)
      .map(({ tool }) => ({ id: `tools-${tool.s}`, group: "tools" as const, title: tool.n, detail: tool.d, meta: tool.c, href: `/${locale}/tools/${tool.s}/` }));
    const matchedPages = index.pages
      .filter((page) => terms.every((term) => page.k.includes(term)))
      .map((page) => ({ id: `pages-${page.h}`, group: "pages" as const, title: page.n, detail: page.d, href: page.h }));
    return [...matchedTools, ...matchedPages];
  }, [index, query, favorites, recents, locale]);

  const safeActive = Math.min(active, Math.max(0, items.length - 1));

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${safeActive}"]`)?.scrollIntoView({ block: "nearest" });
  }, [safeActive]);

  const go = (item: Item | undefined) => {
    if (!item) return;
    setOpen(false);
    router.push(item.href);
  };

  const onInputKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => Math.min(current + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(items[safeActive]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      hide();
    }
  };

  if (!open) return null;

  const groupLabel = { favorites: labels.favorites, recents: labels.recents, tools: labels.tools, pages: labels.pages };
  const groupIcon = { favorites: Star, recents: History, tools: Wrench, pages: FileText };

  return (
    <div className="ws-cmdk-layer" onMouseDown={(event) => event.target === event.currentTarget && hide()}>
      <div className="ws-cmdk" role="dialog" aria-modal="true" aria-label={labels.placeholder}>
        <label className="ws-cmdk-search">
          <Search size={18} strokeWidth={1.7} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            placeholder={labels.placeholder}
            aria-label={labels.placeholder}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={items[safeActive] ? `${listId}-${items[safeActive].id}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>esc</kbd>
        </label>

        <div ref={listRef} id={listId} className="ws-cmdk-list" role="listbox" aria-label={labels.tools}>
          {index === null ? <p className="ws-cmdk-empty">…</p> : null}
          {index !== null && items.length === 0 ? <p className="ws-cmdk-empty">{labels.empty}</p> : null}
          {items.map((item, position) => {
            const Icon = groupIcon[item.group];
            const showHeading = position === 0 || items[position - 1].group !== item.group;
            return (
              <div key={item.id}>
                {showHeading ? <p className="ws-cmdk-group">{groupLabel[item.group]}</p> : null}
                <div
                  id={`${listId}-${item.id}`}
                  role="option"
                  aria-selected={position === safeActive}
                  data-index={position}
                  className="ws-cmdk-item"
                  onMouseMove={() => setActive(position)}
                  onClick={() => go(item)}
                >
                  <span className="ws-cmdk-icon" aria-hidden="true">
                    <Icon size={15} strokeWidth={1.7} />
                  </span>
                  <span className="ws-cmdk-text">
                    <strong>{item.title}</strong>
                    <span>{item.detail}</span>
                  </span>
                  {item.meta ? <em className="ws-cmdk-meta">{item.meta}</em> : null}
                  <CornerDownLeft className="ws-cmdk-enter" size={14} aria-hidden="true" />
                </div>
              </div>
            );
          })}
        </div>

        <footer className="ws-cmdk-foot" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {labels.hintNavigate}
          </span>
          <span>
            <kbd>↵</kbd> {labels.hintOpen}
          </span>
          <span>
            <kbd>esc</kbd> {labels.hintClose}
          </span>
        </footer>
      </div>
    </div>
  );
}

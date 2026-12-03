import type { Locale } from "@/lib/i18n";
import { content } from "@/lib/content";
import { normalizeSearch } from "@/lib/search";
import { categoryOrder, localizedCategory } from "./categories";
import { getToolI18n } from "./i18n";
import { tools } from "./registry";

export type SearchTool = { s: string; n: string; d: string; c: string; k: string };
export type SearchPage = { n: string; d: string; h: string; k: string };
export type SearchIndex = { tools: SearchTool[]; pages: SearchPage[] };

export function toolSearchText(slug: string, locale: Locale) {
  const local = getToolI18n(slug, locale);
  const english = getToolI18n(slug, "en");
  return normalizeSearch(
    [local.name, local.short, local.description, ...local.keywords, english.name, ...english.keywords, slug.replace(/-/g, " ")].join(" ")
  );
}

export function buildSearchIndex(locale: Locale): SearchIndex {
  const page = content[locale];
  const base = `/${locale}`;
  const indexTools = tools
    .filter((tool) => tool.status !== "soon")
    .map((tool) => {
      const i18n = getToolI18n(tool.slug, locale);
      return { s: tool.slug, n: i18n.name, d: i18n.short, c: localizedCategory(locale, tool.category).name, k: toolSearchText(tool.slug, locale) };
    });
  const pages = [
    { n: page.toolsSection.eyebrow, d: page.meta.title, h: `${base}/` },
    { n: page.libraryPage.nav, d: page.home.resources.library, h: `${base}/library/` },
    { n: page.catalogIndexPage.nav, d: page.home.resources.catalog, h: `${base}/catalog/` },
    { n: page.blockchainPage.nav, d: page.home.resources.blockchain, h: `${base}/blockchain/` },
    { n: page.fontsPage.nav, d: page.home.resources.fonts, h: `${base}/fonts/` },
    { n: page.glossaryPage.nav, d: page.home.resources.glossary, h: `${base}/glossary/` },
    { n: page.gallery.nav, d: page.home.resources.components, h: `${base}/components/` },
    { n: page.nav.about, d: page.about.intro, h: `${base}/about/` },
    { n: page.feedback.title, d: page.feedback.intro, h: `${base}/feedback/` },
    ...categoryOrder.map((id) => {
      const category = localizedCategory(locale, id);
      return { n: category.name, d: category.short, h: `${base}/category/${id}/` };
    })
  ].map((item) => ({ ...item, k: normalizeSearch(`${item.n} ${item.d}`) }));
  return { tools: indexTools, pages };
}

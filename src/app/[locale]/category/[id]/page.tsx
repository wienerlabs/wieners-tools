import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoJsonLd } from "@/components/seo-json-ld";
import { SiteShell } from "@/components/site-shell";
import { ToolCard } from "@/components/tool-card";
import { ToolExplorer } from "@/components/tool-explorer";
import { content } from "@/lib/content";
import { isLocale, locales, type Locale } from "@/lib/i18n";
import { absoluteUrl, breadcrumbSchema, buildPageMetadata } from "@/lib/site";
import { categoryGroups, categoryOrder, groupOrder, localizedCategory } from "@/lib/tools/categories";
import { getToolI18n } from "@/lib/tools/i18n";
import { tools } from "@/lib/tools/registry";
import type { CategoryId, ToolDefinition } from "@/lib/tools/types";

type PageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export function generateStaticParams() {
  return locales.flatMap((locale) => categoryOrder.map((id) => ({ locale, id })));
}

async function getParams(params: PageProps["params"]) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !categoryOrder.includes(id as CategoryId)) notFound();
  return { locale: locale as Locale, id: id as CategoryId };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, id } = await getParams(params);
  const category = localizedCategory(locale, id);
  return buildPageMetadata({ locale, slug: `/category/${id}/`, title: category.name, description: category.description });
}

function Grid({ locale, items }: { locale: Locale; items: ToolDefinition[] }) {
  return (
    <ul className="ws-card-grid">
      {items.map((tool) => (
        <li key={tool.slug} data-slug={tool.slug}>
          <ToolCard locale={locale} tool={tool} i18n={getToolI18n(tool.slug, locale)} />
        </li>
      ))}
    </ul>
  );
}

export default async function CategoryPage({ params }: PageProps) {
  const { locale, id } = await getParams(params);
  const page = content[locale];
  const category = localizedCategory(locale, id);
  const available = tools.filter((tool) => tool.status !== "soon");
  const items = available.filter((tool) => tool.category === id);
  const groups = groupOrder.filter((group) => items.some((tool) => tool.group === group));
  const ungrouped = items.filter((tool) => !tool.group || !groups.includes(tool.group));

  const categories = categoryOrder.map((categoryId) => ({
    id: categoryId,
    name: localizedCategory(locale, categoryId).name,
    count: available.filter((tool) => tool.category === categoryId).length
  }));

  const breadcrumbs = breadcrumbSchema([
    { name: page.toolsSection.eyebrow, url: absoluteUrl(`/${locale}/`) },
    { name: category.name, url: absoluteUrl(`/${locale}/category/${id}/`) }
  ]);

  return (
    <>
      <SeoJsonLd data={breadcrumbs} />
      <SiteShell locale={locale}>
        <section className="ws-page-hero ws-home-hero">
          <p className="ws-eyebrow">
            {page.browse.eyebrow} {"/"} {page.browse.count.replace("{count}", String(items.length))}
          </p>
          <h1 className="ws-display">{category.name}</h1>
          <p className="ws-lead">{category.description}</p>
        </section>

        <ToolExplorer
          locale={locale}
          categories={categories}
          active={id}
          total={available.length}
          shown={items.map((tool) => tool.slug)}
          labels={{
            search: page.toolsSection.searchPlaceholder,
            all: page.toolsSection.all,
            empty: page.toolsSection.empty,
            favorites: page.launcher.favorites,
            recents: page.launcher.recents,
            clearRecents: page.launcher.clearRecents,
            moreMatches: page.browse.moreMatches,
            categories: page.toolsSection.eyebrow
          }}
        >
          {ungrouped.length > 0 ? (
            <section className="ws-category" data-section>
              <Grid locale={locale} items={ungrouped} />
            </section>
          ) : null}
          {groups.map((group) => (
            <section key={group} id={group} className="ws-category" data-section>
              <header className="ws-category-head">
                <h2>{categoryGroups[locale][group] ?? group}</h2>
              </header>
              <Grid locale={locale} items={items.filter((tool) => tool.group === group)} />
            </section>
          ))}
        </ToolExplorer>
      </SiteShell>
    </>
  );
}

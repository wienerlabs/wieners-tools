import { isLocale, locales } from "@/lib/i18n";
import { buildSearchIndex } from "@/lib/tools/search-index";

export const dynamic = "force-static";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return new Response("Not found", { status: 404 });
  return Response.json(buildSearchIndex(locale));
}

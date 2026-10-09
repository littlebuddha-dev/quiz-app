import type { MetadataRoute } from 'next';

export const SITEMAP_LOCALES = ['ja', 'en', 'zh'] as const;
export type HomeSection = 'discover' | 'learn' | 'library';

export function homePageUrl(siteUrl: string, section: HomeSection, locale: string) {
  const url = new URL('/', siteUrl);
  if (section === 'learn') url.searchParams.set('mode', 'learn');
  if (section === 'library') url.searchParams.set('library', '1');
  url.searchParams.set('lang', locale);
  return url.toString();
}

export function languageAlternates(urlForLocale: (locale: string) => string) {
  return Object.fromEntries(SITEMAP_LOCALES.map(locale => [locale === 'zh' ? 'zh-CN' : locale, urlForLocale(locale)]));
}

export function publicStaticSitemap(siteUrl: string): MetadataRoute.Sitemap {
  const home = (['discover', 'learn', 'library'] as const).flatMap(section => {
    const urlForLocale = (locale: string) => homePageUrl(siteUrl, section, locale);
    return SITEMAP_LOCALES.map(locale => ({
      url: urlForLocale(locale),
      alternates: { languages: languageAlternates(urlForLocale) },
    }));
  });
  // Only anonymously accessible, canonical pages. Unknown modification dates are omitted.
  return [...home, ...['/ranking', '/new', '/popular', '/game', '/privacy', '/terms', '/contact'].map(path => ({ url: new URL(path, siteUrl).toString() }))];
}

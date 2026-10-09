import type { MetadataRoute } from 'next';
import { publicConcepts } from '@/lib/knowledge-store';
import { createPrisma } from '@/lib/prisma';
import { getCloudflareContext } from '@/lib/cloudflare';
import { getSiteUrl } from '@/lib/site-config';
import { PUBLIC_AGE_GROUPS } from '@/lib/public-collections';
import { languageAlternates, publicStaticSitemap, SITEMAP_LOCALES } from '@/lib/sitemap-pages';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const { env } = await getCloudflareContext({ async: true });
  const prisma = createPrisma(env);
  // Fetch the entire public catalog. A database failure must not masquerade as a valid,
  // truncated sitemap and tell crawlers that previously published pages have disappeared.
  const [quizzes, channels, categories, concepts] = await Promise.all([
    prisma.quiz.findMany({
      select: { id: true, updatedAt: true, createdAt: true },
      orderBy: { id: 'asc' },
    }),
    prisma.channel.findMany({
      select: { id: true, updatedAt: true, createdAt: true },
      orderBy: { id: 'asc' },
    }),
    prisma.category.findMany({
      select: { id: true, updatedAt: true, createdAt: true },
      orderBy: { id: 'asc' },
    }),
    publicConcepts(prisma),
  ]);

  const conceptRoutes: MetadataRoute.Sitemap = concepts.flatMap(concept => {
    const urlForLocale = (locale: string) => `${siteUrl}/concepts/${encodeURIComponent(concept.slug)}?lang=${locale}`;
    // Record.updatedAt also changes for unpublished drafts; it is not a publication date.
    return SITEMAP_LOCALES.map(locale => ({
      url: urlForLocale(locale),
      alternates: { languages: languageAlternates(urlForLocale) },
    }));
  });
  const entries: MetadataRoute.Sitemap = [
    ...publicStaticSitemap(siteUrl),
    ...conceptRoutes,
    ...quizzes.map(quiz => ({ url: `${siteUrl}/watch/${encodeURIComponent(quiz.id)}`, lastModified: quiz.updatedAt || quiz.createdAt })),
    ...channels.map(channel => ({ url: `${siteUrl}/channel/${encodeURIComponent(channel.id)}`, lastModified: channel.updatedAt || channel.createdAt })),
    ...categories.map(category => ({ url: `${siteUrl}/category/${encodeURIComponent(category.id)}`, lastModified: category.updatedAt || category.createdAt })),
    ...PUBLIC_AGE_GROUPS.map(group => ({ url: `${siteUrl}/age/${group.key}` })),
  ];
  // Fail explicitly rather than silently cutting off entries at the protocol limit.
  if (entries.length > 50_000) throw new Error('Sitemap exceeds 50,000 URLs; split it into indexed sitemaps.');
  return entries;
}

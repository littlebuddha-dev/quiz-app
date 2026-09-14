import { cache } from 'react';
import type { Metadata } from 'next';
import { getAbsoluteUrl, getDefaultOgImageUrl, resolveMetadataImageUrl } from '@/lib/metadata';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { publicConcepts } from '@/lib/knowledge-store';
import { getServerLocale } from '@/lib/locale-server';
import ConceptReader from '@/app/components/knowledge/ConceptReader';
export const dynamic = 'force-dynamic';
const getCatalog = cache(() => publicConcepts(prisma));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [catalog, locale] = await Promise.all([getCatalog(), getServerLocale()]);
  const c = catalog.find(c => c.slug === slug);
  if (!c) return { title: 'Topic not found', robots: { index: false } };
  const canonical = getAbsoluteUrl(`/concepts/${c.slug}?lang=${locale}`);
  const image = resolveMetadataImageUrl(c.imageUrl) || getDefaultOgImageUrl();
  return {
    title: c.title[locale], description: c.summary[locale],
    alternates: { canonical, languages: Object.fromEntries(['ja', 'en', 'zh'].map(lang => [lang === 'zh' ? 'zh-CN' : lang, getAbsoluteUrl(`/concepts/${c.slug}?lang=${lang}`)])) },
    openGraph: { type: 'article', title: c.title[locale], description: c.summary[locale], url: canonical, images: [image], locale: ({ja:'ja_JP',en:'en_US',zh:'zh_CN'})[locale] },
    twitter: { card: 'summary_large_image', title: c.title[locale], description: c.summary[locale], images: [image] },
  };
}
export default async function ConceptPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const concept = catalog.find(c => c.slug === slug);
  if (!concept) notFound();
  const locale = await getServerLocale();
  const quizzes = await prisma.quiz.findMany({ where: { id: { in: concept.quizIds } }, select: { id: true, translations: { select: { title: true, locale: true } } } });
  const linkedQuizzes = concept.quizIds.flatMap(id => {
    const q = quizzes.find(q => q.id === id);
    return q ? [{ id, title: (q.translations.find(t => t.locale === locale) ?? q.translations[0])?.title ?? id }] : [];
  });
  return <ConceptReader key={slug} concept={concept} catalog={catalog} linkedQuizzes={linkedQuizzes}/>;
}

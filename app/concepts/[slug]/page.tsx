import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { publicConcepts } from '@/lib/knowledge-store';
import { getServerLocale } from '@/lib/locale-server';
import ConceptReader from '@/app/components/knowledge/ConceptReader';
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [catalog, locale] = await Promise.all([publicConcepts(prisma), getServerLocale()]);
  const c = catalog.find(c => c.slug === slug);
  return { title: c ? `${c.title[locale]} | CUE` : 'CUE', description: c?.summary[locale] };
}
export default async function ConceptPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await publicConcepts(prisma);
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

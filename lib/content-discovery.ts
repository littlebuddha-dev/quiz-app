import type { Locale } from '@/app/types';
import type { KnowledgeConcept } from './knowledge-model';

export type ConceptSummary = Pick<KnowledgeConcept, 'slug' | 'title' | 'summary' | 'quizIds'>;
export type QuizPreview = {
  id: string;
  imageUrl: string;
  targetAge: number;
  translations: { locale: string; title: string; imageUrl: string | null }[];
};

export function summarizeConcepts(concepts: KnowledgeConcept[]): ConceptSummary[] {
  return concepts.map(({ slug, title, summary, quizIds }) => ({ slug, title, summary, quizIds }));
}
export function searchConcepts(concepts: ConceptSummary[], query: string) {
  const term = query.normalize('NFKC').trim().toLocaleLowerCase();
  return concepts.filter(c => [...Object.values(c.title), ...Object.values(c.summary)].some(text => text.normalize('NFKC').toLocaleLowerCase().includes(term)));
}
export function quizPreviewTitle(quiz: QuizPreview, locale: Locale) {
  return quiz.translations.find(t => t.locale === locale) ?? quiz.translations.find(t => t.locale === 'ja') ?? quiz.translations[0];
}

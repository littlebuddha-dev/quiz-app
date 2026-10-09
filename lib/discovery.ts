import type { KnowledgeConcept } from './knowledge-model';
import { learningOrder } from './knowledge-model';

// Choose once on the server so SSR and hydration always use the same edition.
export function discoveryDay(now = new Date()): number {
  return Math.floor((now.getTime() + 9 * 60 * 60 * 1000) / 86400000);
}
export function dailyIndex(day: number, count: number): number {
  return count > 0 ? ((day % count) + count) % count : 0;
}
export type ReadingProgress = { completed: string[]; last: string | null };
export function parseReadingProgress(raw: string): ReadingProgress {
  try {
    const data = JSON.parse(raw);
    const validSlug = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) && v.length <= 80;
    return { completed: Array.isArray(data?.completed) ? [...new Set<string>(data.completed.filter(validSlug))].slice(-500) : [], last: validSlug(data?.last) ? data.last : null };
  } catch { return { completed: [], last: null }; }
}
export function readingJourney(catalog: KnowledgeConcept[], progress: ReadingProgress) {
  const ordered = learningOrder(catalog);
  const completed = new Set(progress.completed);
  const last = ordered.find(c => c.slug === progress.last && !completed.has(c.slug));
  return { completed: ordered.filter(c => completed.has(c.slug)).length, next: last ?? ordered.find(c => !completed.has(c.slug)) };
}
export function nextConcept(catalog: KnowledgeConcept[], completedSlugs: string[], currentSlug: string) {
  const ordered = learningOrder(catalog);
  const current = ordered.find(c => c.slug === currentSlug);
  const completed = new Set([...completedSlugs, currentSlug]);
  const unread = ordered.filter(c => !completed.has(c.slug));
  if (!current) return unread[0];
  const ready = unread.filter(c => c.prerequisiteSlugs.every(slug => completed.has(slug)));
  return unread.find(c => current.prerequisiteSlugs.includes(c.slug))
    ?? ready.find(c => c.prerequisiteSlugs.includes(currentSlug))
    ?? ready.find(c => current.relatedSlugs.includes(c.slug))
    ?? ready.find(c => c.domain === current.domain)
    ?? ready[0];
}

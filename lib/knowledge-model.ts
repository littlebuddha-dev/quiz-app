import { concepts, conceptSource, type Localized } from './concepts';
import { additionalConcepts, starterLearning } from './learning-seeds';
export const LOCALES = ['ja', 'en', 'zh'] as const;
export const DOMAINS = ['space', 'life', 'human', 'society', 'math', 'language', 'matter', 'technology', 'art', 'earth'] as const;
export type LearningDesign = {
  objective: Localized;
  example: Localized;
  misconception: Localized;
  transfer: Localized;
  answerExplanations: Localized[];
};
export type KnowledgeConcept = (typeof concepts)[number] & {
  domain: string;
  sortOrder: number;
  featured: boolean;
  hook: Localized;
  sources: { label: string; url: string; evidence?: string }[];
  learning?: LearningDesign;
  relatedSlugs: string[];
  prerequisiteSlugs: string[];
  quizIds: string[];
  imageUrl: string;
  imageAlt?: Localized;
  imageCaption?: Localized;
  videoUrl: string;
  audioUrl: string;
  simulation: 'none' | 'gravity' | 'fractions' | 'photosynthesis' | 'dice';
};
export type Revision = { version: number; at: string; action: string; actor: string; draft: KnowledgeConcept };
export type ConceptRecord = {
  version: number;
  draft: KnowledgeConcept;
  published: KnowledgeConcept | null;
  archived: boolean;
  updatedAt: string;
  history: Revision[];
};
export const emptyLocalized = (): Localized => ({ ja: '', en: '', zh: '' });
export const blankLearning = (): LearningDesign => ({ objective: emptyLocalized(), example: emptyLocalized(), misconception: emptyLocalized(), transfer: emptyLocalized(), answerExplanations: Array.from({ length: 3 }, emptyLocalized) });
export function blankConcept(): KnowledgeConcept {
  return { slug: '', title: emptyLocalized(), summary: emptyLocalized(), hook: emptyLocalized(),
    levels: Array.from({ length: 4 }, emptyLocalized), formula: '', question: emptyLocalized(),
    answers: Array.from({ length: 3 }, emptyLocalized), correct: 0, domain: 'space', sortOrder: 0,
    featured: false, sources: [], relatedSlugs: [], prerequisiteSlugs: [], quizIds: [],
    imageUrl: '', videoUrl: '', audioUrl: '', simulation: 'none' };
}
export const seedConcepts: KnowledgeConcept[] = [...concepts.map((c, i): KnowledgeConcept => ({
  ...c, domain: 'space', sortOrder: [1, 0, 2][i], featured: i === 0,
  hook: i === 0 ? { ja: 'もし地球の質量が、2倍になったら？', en: 'What if Earth had twice the mass?', zh: '如果地球的质量变成两倍呢？' } : c.title,
  sources: [{ label: 'NASA · Gravity & Mechanics', url: conceptSource, evidence: 'Newtonian gravity scales with both masses and inversely with squared center-to-center distance. Weight depends on local gravity; mass is distinct from weight. For circular orbits with negligible satellite mass, speed is sqrt(GM/r). The model assumes spherical bodies and weak gravitational fields.' }],
  learning: starterLearning[c.slug],
  relatedSlugs: concepts.filter(other => other.slug !== c.slug).map(other => other.slug),
  prerequisiteSlugs: i === 0 ? ['mass'] : i === 2 ? ['gravity'] : [], quizIds: [],
  imageUrl: '', videoUrl: '', audioUrl: '', simulation: 'gravity',
})), ...additionalConcepts];
export function seedRecord(draft: KnowledgeConcept): ConceptRecord {
  return { version: 0, draft, published: draft, archived: false, updatedAt: '', history: [] };
}
export function safeMediaUrl(value: string): boolean {
  if (!value) return true;
  if (/^\/(?:uploads\/|knowledge\/)[a-zA-Z0-9_./%-]+$/.test(value) && !value.includes('..')) return true;
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; }
}
export function validateConcept(value: unknown, publishing = false): string[] {
  if (!value || typeof value !== 'object') return ['document'];
  const c = value as KnowledgeConcept;
  const errors: string[] = [];
  const string = (v: unknown, key: string, required = false, max = 12000) => {
    if (typeof v !== 'string' || v.length > max || (required && !v.trim())) errors.push(key);
  };
  const localized = (v: unknown, key: string, required = publishing) => {
    for (const locale of LOCALES) string((v as Localized)?.[locale], `${key}.${locale}`, required);
  };
  if (typeof c.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug) || c.slug.length > 80) errors.push('slug');
  localized(c.title, 'title'); string(c.title?.ja, 'title.ja', true, 200);
  localized(c.summary, 'summary'); localized(c.hook, 'hook', false); localized(c.question, 'question');
  if (!Array.isArray(c.levels) || c.levels.length !== 4) errors.push('levels');
  else c.levels.forEach((v, i) => localized(v, `levels.${i}`));
  if (!Array.isArray(c.answers) || c.answers.length !== 3) errors.push('answers');
  else {
    c.answers.forEach((v, i) => localized(v, `answers.${i}`));
    if (publishing) for (const locale of LOCALES) {
      if (new Set(c.answers.map(a => typeof a?.[locale] === 'string' ? a[locale].trim() : '')).size !== 3) errors.push(`answers.distinct.${locale}`);
    }
  }
  if (!Number.isInteger(c.correct) || c.correct < 0 || c.correct > 2) errors.push('correct');
  string(c.formula, 'formula', false, 1000);
  for (const key of ['imageAlt', 'imageCaption'] as const) if (c[key] !== undefined) localized(c[key], key, publishing && !!c.imageUrl);
  if (c.learning !== undefined) {
    if (!c.learning || typeof c.learning !== 'object') errors.push('learning');
    else {
      for (const key of ['objective', 'example', 'misconception', 'transfer'] as const) localized(c.learning[key], `learning.${key}`);
      if (!Array.isArray(c.learning.answerExplanations) || c.learning.answerExplanations.length !== 3) errors.push('learning.answerExplanations');
      else c.learning.answerExplanations.forEach((v, i) => localized(v, `learning.answerExplanations.${i}`));
    }
  }
  if (!DOMAINS.includes(c.domain as typeof DOMAINS[number])) errors.push('domain');
  if (!Number.isInteger(c.sortOrder) || Math.abs(c.sortOrder) > 100000) errors.push('sortOrder');
  if (typeof c.featured !== 'boolean') errors.push('featured');
  if (!['none', 'gravity', 'fractions', 'photosynthesis', 'dice'].includes(c.simulation)) errors.push('simulation');
  for (const key of ['imageUrl', 'videoUrl', 'audioUrl'] as const) {
    string(c[key], key, false, 2048);
    if (typeof c[key] === 'string' && !safeMediaUrl(c[key])) errors.push(key);
  }
  if (!Array.isArray(c.sources) || c.sources.length > 20 || (publishing && !c.sources.length)) errors.push('sources');
  else c.sources.forEach((s, i) => {
    string(s?.label, `sources.${i}.label`, true, 300);
    string(s?.url, `sources.${i}.url`, true, 2048);
    if (s?.evidence !== undefined) string(s.evidence, `sources.${i}.evidence`, false, 6000);
    if (typeof s?.url !== 'string' || !s.url.startsWith('https://') || !safeMediaUrl(s.url)) errors.push(`sources.${i}.url`);
  });
  for (const key of ['relatedSlugs', 'prerequisiteSlugs', 'quizIds'] as const) {
    if (!Array.isArray(c[key]) || c[key].length > 50 || c[key].some(v => typeof v !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(v)) || new Set(c[key]).size !== c[key].length) errors.push(key);
    if (key !== 'quizIds' && Array.isArray(c[key]) && c[key].includes(c.slug)) errors.push(`${key}.self`);
  }
  return [...new Set(errors)];
}
export function publicationIssues(c: KnowledgeConcept, records: ConceptRecord[]): string[] {
  const errors = validateConcept(c, true);
  if (errors.length) return errors;
  const published = new Map(records.filter(r => r.published && !r.archived).map(r => [r.draft.slug, r.published!]));
  for (const slug of c.prerequisiteSlugs) if (!published.has(slug)) errors.push(`prerequisites.unpublished:${slug}`);
  for (const slug of [...c.relatedSlugs, ...c.prerequisiteSlugs]) if (!records.some(r => r.draft.slug === slug && !r.archived)) errors.push(`relations.missing:${slug}`);
  published.set(c.slug, c);
  const visiting = new Set<string>(), visited = new Set<string>();
  function cycle(slug: string): boolean {
    if (visiting.has(slug)) return true;
    if (visited.has(slug)) return false;
    visiting.add(slug);
    for (const next of published.get(slug)?.prerequisiteSlugs ?? []) if (cycle(next)) return true;
    visiting.delete(slug); visited.add(slug); return false;
  }
  if (cycle(c.slug)) errors.push('prerequisites.cycle');
  return [...new Set(errors)];
}

export function learningOrder(catalog: KnowledgeConcept[]): KnowledgeConcept[] {
  const result: KnowledgeConcept[] = [], seen = new Set<string>();
  const bySlug = new Map(catalog.map(c => [c.slug, c]));
  function visit(c: KnowledgeConcept) {
    if (seen.has(c.slug)) return;
    seen.add(c.slug);
    for (const slug of c.prerequisiteSlugs) { const prerequisite = bySlug.get(slug); if (prerequisite) visit(prerequisite); }
    result.push(c);
  }
  catalog.forEach(visit);
  return result;
}

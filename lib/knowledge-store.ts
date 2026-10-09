import type { PrismaClient } from '@prisma/client';
import { seedConcepts, seedRecord, validateConcept, publicationIssues, type ConceptRecord, type KnowledgeConcept } from './knowledge-model';
export const KNOWLEDGE_PREFIX = 'knowledge:concept:';
export class KnowledgeError extends Error {
  constructor(public code: string, public status = 400, public issues: string[] = []) { super(code); }
}
export async function listConceptRecords(db: PrismaClient): Promise<ConceptRecord[]> {
  const rows = await db.setting.findMany({ where: { key: { startsWith: KNOWLEDGE_PREFIX } } });
  const records = new Map(seedConcepts.map(c => [c.slug, seedRecord(c)]));
  for (const row of rows) {
    const record = JSON.parse(row.value) as ConceptRecord;
    if (validateConcept(record.draft).length || record.draft.slug !== row.key.slice(KNOWLEDGE_PREFIX.length)) throw new KnowledgeError('CORRUPT_DOCUMENT', 500);
    records.set(record.draft.slug, record);
  }
  return [...records.values()].sort((a, b) => a.draft.sortOrder - b.draft.sortOrder || a.draft.slug.localeCompare(b.draft.slug));
}
export async function publicConcepts(db: PrismaClient): Promise<KnowledgeConcept[]> {
  return (await listConceptRecords(db)).filter(r => !r.archived && r.published).map(r => ({ ...r.published!, sources: r.published!.sources.map(({ label, url }) => ({ label, url })) })).sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
}
export type SaveCommand = { action: 'save' | 'publish' | 'unpublish' | 'archive' | 'restore'; version: number; draft: KnowledgeConcept; reviewed?: boolean; create?: boolean; restoreVersion?: number };
export async function writeConcept(db: PrismaClient, command: SaveCommand, actor: string): Promise<ConceptRecord> {
  if (!command || typeof command !== 'object') throw new KnowledgeError('BAD_REQUEST');
  const issues = validateConcept(command.draft);
  if (issues.length) throw new KnowledgeError('VALIDATION', 422, issues);
  if (!['save', 'publish', 'unpublish', 'archive', 'restore'].includes(command.action) || !Number.isInteger(command.version) || command.version < 0) throw new KnowledgeError('BAD_REQUEST');
  // SQLite serializes these short transactions. Version checks protect stale editors.
  return db.$transaction(async tx => {
    const key = KNOWLEDGE_PREFIX + command.draft.slug;
    const row = await tx.setting.findUnique({ where: { key } });
    const seed = seedConcepts.find(c => c.slug === command.draft.slug);
    const current: ConceptRecord | undefined = row ? JSON.parse(row.value) : seed ? seedRecord(seed) : undefined;
    if (command.create && current) throw new KnowledgeError('SLUG_EXISTS', 409);
    if ((current?.version ?? 0) !== command.version) throw new KnowledgeError('CONFLICT', 409);
    if (!current && command.action !== 'save') throw new KnowledgeError('SAVE_FIRST', 409);
    const records = await listConceptRecords(tx as PrismaClient);
    if (!current && records.length >= 500) throw new KnowledgeError('CATALOG_LIMIT', 422);
    let draft = command.draft;
    if (command.action === 'restore') {
      const revision = current?.history.find(r => r.version === command.restoreVersion);
      if (!revision) throw new KnowledgeError('REVISION_MISSING', 404);
      draft = revision.draft;
    }
    if (command.action === 'publish') {
      if (command.reviewed !== true) throw new KnowledgeError('REVIEW_REQUIRED', 422);
      const issues = publicationIssues(draft, records);
      if (issues.length) throw new KnowledgeError('VALIDATION', 422, issues);
      const count = await tx.quiz.count({ where: { id: { in: draft.quizIds } } });
      if (count !== draft.quizIds.length) throw new KnowledgeError('VALIDATION', 422, ['quizIds.missing']);
    }
    if (command.action === 'archive' || command.action === 'unpublish') {
      const dependents = records.filter(r => !r.archived && r.published?.prerequisiteSlugs.includes(draft.slug));
      if (dependents.length) throw new KnowledgeError('DEPENDENTS', 409, dependents.map(r => r.draft.slug));
    }
    const at = new Date().toISOString();
    const next: ConceptRecord = {
      version: (current?.version ?? 0) + 1, draft,
      published: command.action === 'publish' ? draft : ['unpublish', 'archive'].includes(command.action) ? null : current?.published ?? null,
      archived: command.action === 'archive', updatedAt: at,
      history: [...(current?.history ?? []), ...(current ? [{ version: current.version, at, action: command.action, actor, draft: current.draft }] : [])].slice(-10),
    };
    const value = JSON.stringify(next);
    if (value.length > 1500000) throw new KnowledgeError('DOCUMENT_TOO_LARGE', 413);
    if (row) {
      const result = await tx.setting.updateMany({ where: { key, value: row.value }, data: { value } });
      if (result.count !== 1) throw new KnowledgeError('CONFLICT', 409);
    } else await tx.setting.create({ data: { key, value } });
    return next;
  });
}

import { NextResponse, type NextRequest } from 'next/server';
import { requireKnowledgeAdmin } from '@/lib/knowledge-auth';
import { KnowledgeError } from '@/lib/knowledge-store';
import { knowledgeResponse } from '@/lib/knowledge-response';
import { prisma } from '@/lib/prisma';
import { checkApiBudget, logApiUsage } from '@/lib/ai-usage';
import { generateAIText, hasAIProvider } from '@/lib/ai-provider';
import { AI_MODELS } from '@/lib/ai-models';
import { validateConcept, type KnowledgeConcept } from '@/lib/knowledge-model';
import { authorConcept, parseReview, type EditorialReview } from '@/lib/concept-authoring';

export const maxDuration = 180;
export async function POST(req: NextRequest) {
  try {
    await requireKnowledgeAdmin();
    const raw = await req.text();
    if (raw.length > 200000) throw new KnowledgeError('DOCUMENT_TOO_LARGE', 413);
    const body = JSON.parse(raw) as { draft: KnowledgeConcept; mode?: string; modelId?: string; reviewerId?: string; feedback?: EditorialReview; brief?: string };
    if (!body || typeof body !== 'object') throw new KnowledgeError('BAD_REQUEST');
    const { draft, modelId } = body;
    const mode = body.mode ?? 'draft';
    if (!['draft', 'review', 'revise'].includes(mode) || (body.brief !== undefined && (typeof body.brief !== 'string' || body.brief.length > 2000))) throw new KnowledgeError('BAD_REQUEST');
    let feedback: EditorialReview | undefined;
    if (mode === 'revise') {
      try { feedback = parseReview(JSON.stringify(body.feedback)); } catch { throw new KnowledgeError('BAD_REVIEW', 422); }
    }
    const issues = validateConcept(draft, mode === 'review');
    if (issues.length || !draft?.summary?.ja?.trim() || !draft.sources.length) throw new KnowledgeError('VALIDATION', 422, issues);
    if (mode !== 'review' && !draft.sources.some(s => (s.evidence?.trim().length ?? 0) >= 40)) throw new KnowledgeError('EVIDENCE_REQUIRED', 422);
    const model = modelId ? AI_MODELS.find(m => m.id === modelId) : AI_MODELS.find(m => hasAIProvider(m.provider));
    if (!model || !hasAIProvider(model.provider)) throw new KnowledgeError('CONFIG_ERROR', 503);
    const reviewer = body.reviewerId ? AI_MODELS.find(m => m.id === body.reviewerId) : model;
    if (!reviewer || !hasAIProvider(reviewer.provider)) throw new KnowledgeError('CONFIG_ERROR', 503);
    const quizzes = draft.quizIds.length ? await prisma.quiz.findMany({
      where: { id: { in: draft.quizIds.slice(0, 8) } },
      select: { id: true, translations: { where: { locale: { in: ['ja', 'en', 'zh'] } }, select: { locale: true, title: true, question: true, explanation: true } } },
      take: 8,
    }) : [];
    const linkedQuizzes = quizzes.map(q => ({ id: q.id, translations: q.translations.map(t => ({ locale: t.locale, title: t.title.slice(0, 200), question: t.question.slice(0, 1500), explanation: (t.explanation ?? '').slice(0, 1500) })) }));
    let result;
    try {
      result = await authorConcept(draft, async (stage, prompt, systemInstruction) => {
        // Re-check between stages; a review must not silently run past the shared budget.
        if ((await checkApiBudget(prisma)).exceeded) throw new KnowledgeError('BUDGET_EXCEEDED', 429);
        const generated = await generateAIText({ model: (stage === 'review' ? reviewer : model).generatorId, prompt, systemInstruction });
        await logApiUsage(prisma, { modelId: generated.model, ...generated.usage, purpose: stage === 'draft' ? 'CONCEPT_DRAFT' : 'CONCEPT_REVIEW' });
        return generated.text;
      }, mode as 'draft' | 'review' | 'revise', linkedQuizzes, feedback, body.brief);
    } catch (error) {
      if (error instanceof KnowledgeError) throw error;
      if (error instanceof SyntaxError || (error instanceof Error && /^INVALID_/.test(error.message))) throw new KnowledgeError('INVALID_AI_OUTPUT', 502);
      throw error;
    }
    return NextResponse.json({ ...result, modelId: model.id, reviewerId: reviewer.id }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return knowledgeResponse(error); }
}

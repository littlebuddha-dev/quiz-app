import { NextResponse, type NextRequest } from 'next/server';
import { requireKnowledgeAdmin } from '@/lib/knowledge-auth';
import { KnowledgeError } from '@/lib/knowledge-store';
import { knowledgeResponse } from '@/lib/knowledge-response';
import { prisma } from '@/lib/prisma';
import { AI_MODELS } from '@/lib/ai-models';
import { checkApiBudget, logApiUsage } from '@/lib/ai-usage';
import { generateAIText, generateAIImage, hasAIProvider } from '@/lib/ai-provider';
import { storeImageBuffer } from '@/lib/image-storage';
import { validateConcept, type KnowledgeConcept } from '@/lib/knowledge-model';
import { parseReview, type EditorialReview } from '@/lib/concept-authoring';
import { CONCEPT_IMAGE_BUDGET_ESTIMATE_USD, VISUAL_STYLES, parseVisualPlan, visualImagePrompt, visualPlanPrompt, visualSystem, type VisualStyle } from '@/lib/concept-visual';

export const maxDuration = 240;
export async function POST(req: NextRequest) {
  try {
    await requireKnowledgeAdmin();
    const raw = await req.text();
    if (raw.length > 200000) throw new KnowledgeError('DOCUMENT_TOO_LARGE', 413);
    const body = JSON.parse(raw) as { draft: KnowledgeConcept; mode: string; style: VisualStyle; modelId?: string; brief?: string; plan?: unknown };
    if (!body || !['plan', 'image'].includes(body.mode) || !VISUAL_STYLES.includes(body.style) || (body.brief !== undefined && (typeof body.brief !== 'string' || body.brief.length > 2000))) throw new KnowledgeError('BAD_REQUEST');
    if (validateConcept(body.draft, true).length) throw new KnowledgeError('VALIDATION', 422);
    if (!body.draft.sources.some(s => (s.evidence?.trim().length ?? 0) >= 40)) throw new KnowledgeError('EVIDENCE_REQUIRED', 422);
    const model = body.modelId ? AI_MODELS.find(m => m.id === body.modelId) : AI_MODELS.find(m => hasAIProvider(m.provider));
    if (!model || !hasAIProvider(model.provider)) throw new KnowledgeError('CONFIG_ERROR', 503);
    const budget = async (reserve = 0) => {
      const state = await checkApiBudget(prisma);
      if (state.exceeded || (reserve > 0 && (!Number.isFinite(state.limit) || !Number.isFinite(state.currentUsage) || state.currentUsage + reserve > state.limit))) throw new KnowledgeError('BUDGET_EXCEEDED', 429);
    };
    if (body.mode === 'plan') {
      await budget();
      const generated = await generateAIText({ model: model.generatorId, systemInstruction: visualSystem, prompt: visualPlanPrompt(body.draft, body.style, body.brief ?? '') });
      await logApiUsage(prisma, { modelId: generated.model, ...generated.usage, purpose: 'CONCEPT_VISUAL_PLAN' });
      let plan;
      try { plan = parseVisualPlan(JSON.parse(generated.text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, ''))); } catch { throw new KnowledgeError('INVALID_AI_OUTPUT', 502); }
      return NextResponse.json({ plan, modelId: model.id }, { headers: { 'Cache-Control': 'no-store' } });
    }
    let plan;
    try { plan = parseVisualPlan(body.plan); } catch { throw new KnowledgeError('INVALID_VISUAL_PLAN', 422); }
    await budget(CONCEPT_IMAGE_BUDGET_ESTIMATE_USD);
    const image = await generateAIImage({ provider: model.provider, model: model.imageModelId, prompt: visualImagePrompt(plan, body.style) });
    if (!image) throw new KnowledgeError('IMAGE_GENERATION_FAILED', 502);
    await logApiUsage(prisma, { modelId: model.imageModelId, promptTokens: 0, candidateTokens: 0, estimatedCost: CONCEPT_IMAGE_BUDGET_ESTIMATE_USD, purpose: 'CONCEPT_IMAGE_ESTIMATE' });
    const buffer = Buffer.from(image.data, 'base64');
    if (!buffer.length || buffer.length > 8 * 1024 * 1024) throw new KnowledgeError('IMAGE_SIZE', 422);
    const mime = buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'image/png' : buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255 ? 'image/jpeg' : buffer.toString('ascii',0,4) === 'RIFF' && buffer.toString('ascii',8,12) === 'WEBP' ? 'image/webp' : null;
    if (!mime) throw new KnowledgeError('IMAGE_FORMAT', 422);
    const stored = await storeImageBuffer(buffer, mime);
    let review: EditorialReview | null = null;
    let reviewError: string | null = null;
    try {
      await budget();
      const checked = await generateAIText({ model: model.generatorId, image: { ...image, mimeType: mime }, systemInstruction: visualSystem, prompt: `Inspect the actual attached generated image, not just the plan. Compare visible entities, anatomy, proportions and relationships with the evidence notes. Flag misleading quantities, impossible causal implications, unwanted text, unclear composition, or captions/alt that describe invisible details. Do not certify factual correctness. Return {verdict:"revise"|"ready_for_editor",summary:{ja,en,zh},issues:[{field:string,severity:"warning"|"error",message:{ja,en,zh}}]}. At most 8 issues. PLAN DATA: ${JSON.stringify(plan)}. CONCEPT DATA: ${JSON.stringify(body.draft)}` });
      await logApiUsage(prisma, { modelId: checked.model, ...checked.usage, purpose: 'CONCEPT_IMAGE_REVIEW' });
      review = parseReview(checked.text);
    } catch (error) { reviewError = error instanceof KnowledgeError ? error.code : 'IMAGE_REVIEW_UNAVAILABLE'; }
    // The candidate asset is stored, but content drafts and published records are never modified here.
    return NextResponse.json({ imageUrl: stored.publicPath, review, reviewError, plan, modelId: model.id, imageModelId: model.imageModelId, estimatedCost: CONCEPT_IMAGE_BUDGET_ESTIMATE_USD }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return knowledgeResponse(error); }
}

// Path: lib/ai-models.ts
// Title: AI Model Definitions (Hybrid Mode & Pricing)
// Purpose: Defines Hybrid Generation Modes and associated pricing for cost tracking.

import type { AIProviderName } from './ai-provider';

export interface AIModel {
  id: string;          // Identifier for the mode
  name: string;        // Display name
  description: string;
  provider: AIProviderName;
  plannerId: string;   // Model for topic suggestion
  generatorId: string; // Model for quiz generation
  imageModelId: string;
}

export const GEMINI_PRIMARY_TEXT_MODEL = "gemini-4-hydrogen";
export const GEMINI_FALLBACK_TEXT_MODEL = "gemini-3.8-flash";
export const GEMINI_FALLBACK_LITE_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_IMAGE_MODEL = "gemini-nano-banana-3";

export const OPENAI_PRIMARY_TEXT_MODEL = "gpt-6.3-astra";
export const OPENAI_BALANCED_TEXT_MODEL = "gpt-6.1-terra";
export const OPENAI_LEGACY_FALLBACK_MODEL = "gpt-5.4-mini";
export const OPENAI_IMAGE_MODEL = "gpt-image-2";
export const MODEL_CATALOG_VERIFIED_AT = "2026-12-22";

export const DEFAULT_MODEL_ID = "hybrid-gemini4-hydrogen";

export const AI_MODELS: AIModel[] = [
  ...[
    { id: DEFAULT_MODEL_ID, model: GEMINI_PRIMARY_TEXT_MODEL, name: "Gemini Hydrogen" },
    { id: "hybrid-gemini4-neon", model: "gemini-4-neon", name: "Gemini Neon" },
    { id: "hybrid-gemini4-carbon", model: "gemini-4-carbon", name: "Gemini Carbon" },
    { id: "hybrid-gemini38-flash", model: GEMINI_FALLBACK_TEXT_MODEL, name: "Gemini 3.8 Flash" },
    { id: "hybrid-gemini-flash-latest", model: GEMINI_FALLBACK_LITE_MODEL, name: "Gemini 3.5 Flash-Lite" },
  ].map(({ id, model, name }): AIModel => ({
    id,
    name,
    description: "Nano Banana 3",
    provider: "gemini",
    plannerId: model,
    generatorId: model,
    imageModelId: GEMINI_IMAGE_MODEL,
  })),
  ...[
    { model: OPENAI_PRIMARY_TEXT_MODEL, name: "GPT-6.3 Astra" },
    { model: "gpt-6.2-sol", name: "GPT-6.2 Sol" },
    { model: OPENAI_BALANCED_TEXT_MODEL, name: "GPT-6.1 Terra" },
    { model: "gpt-6-luna", name: "GPT-6 Luna" },
  ].map(({ model, name }): AIModel => ({
    id: `hybrid-openai-${model}`,
    name,
    description: "GPT Image 2",
    provider: "openai",
    plannerId: model,
    generatorId: model,
    imageModelId: OPENAI_IMAGE_MODEL,
  })),
];

export const LEGACY_MODEL_ID_ALIASES: Record<string, string> = {
  "hybrid-gemini37-flash": "hybrid-gemini38-flash",
  "hybrid-gemini36-flash": "hybrid-gemini38-flash",
  "hybrid-gemini35-flash": "hybrid-gemini38-flash",
  "hybrid-gemini3.1-pro": "hybrid-gemini4-carbon",
  "hybrid-gemini25-pro": "hybrid-gemini38-flash",
  "hybrid-gemini2-flash": "hybrid-gemini-flash-latest",
  "hybrid-gemini25-flash-lite": "hybrid-gemini-flash-latest",
  "hybrid-openai-gpt-6-astra": `hybrid-openai-${OPENAI_PRIMARY_TEXT_MODEL}`,
  "hybrid-openai-gpt-5.6-sol": "hybrid-openai-gpt-6.2-sol",
  "hybrid-openai-gpt-5.6-terra": `hybrid-openai-${OPENAI_BALANCED_TEXT_MODEL}`,
  "hybrid-openai-gpt-5.6-luna": "hybrid-openai-gpt-6-luna",
  "hybrid-openai-gpt5.5": "hybrid-openai-gpt-6.2-sol",
  "hybrid-openai-gpt-5.5": "hybrid-openai-gpt-6.2-sol",
  "hybrid-openai-gpt5.4-mini": "hybrid-openai-gpt-6-luna",
  "hybrid-openai-gpt-5.4-mini": "hybrid-openai-gpt-6-luna",
  "gemini-3-pro-preview": "gemini-3.1-pro-preview",
  "gemini-3.1-pro": "gemini-3.1-pro-preview",
  "gemini-3-flash": "gemini-3-flash-preview",
  "gemini-3.7-flash": GEMINI_FALLBACK_TEXT_MODEL,
  "gemini-flash-latest": GEMINI_PRIMARY_TEXT_MODEL,
  "gemini-2.0-flash": GEMINI_FALLBACK_LITE_MODEL,
  "gemini-2.5-flash": GEMINI_FALLBACK_LITE_MODEL,
  "gemini-2.5-pro": GEMINI_FALLBACK_TEXT_MODEL,
  "imagen-4.0-generate-001": GEMINI_IMAGE_MODEL,
  "imagen-4.0-ultra-generate-001": GEMINI_IMAGE_MODEL,
  "imagen-4.0-fast-generate-001": GEMINI_IMAGE_MODEL,
};

// Pricing per 1,000,000 tokens (USD)
// Verified 2026-12-22: https://ai.google.dev/gemini-api/docs/pricing
// https://developers.openai.com/api/docs/models (standard text-token rates)
export const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  "gemini-4-hydrogen": { input: 1.50, output: 7.50 },
  "gemini-4-neon": { input: 3.00, output: 15.00 },
  "gemini-4-carbon": { input: 4.00, output: 20.00 },
  "gpt-6.3-astra": { input: 8.00, output: 40.00 },
  "gpt-6.2-sol": { input: 2.00, output: 10.00 },
  "gpt-6.1-terra": { input: 1.00, output: 5.00 },
  "gpt-6-luna": { input: 0.10, output: 0.50 },
  "gemini-3.8-flash": { input: 1.50, output: 7.50 },
  "gemini-3.7-flash": { input: 1.50, output: 7.50 },
  "gemini-3.6-flash": { input: 1.50, output: 7.50 },
  "gemini-3.5-flash": { input: 1.50, output: 9.00 },
  "gemini-3.1-pro-preview": { input: 5.00, output: 30.00 },
  "gemini-3.5-flash-lite": { input: 0.30, output: 2.50 },
  "gemini-3.1-flash-lite": { input: 0.25, output: 1.50 },
  "gemini-3-flash-preview": { input: 0.50, output: 3.00 },
  "gemini-3.1-flash-image": { input: 0.50, output: 3.00 },
  "gemini-2.5-pro": { input: 1.25, output: 10.00 },
  "gemini-2.5-flash": { input: 0.30, output: 2.50 },
  "gemini-2.5-flash-lite": { input: 0.10, output: 0.40 },
  "gpt-6-astra": { input: 10.00, output: 50.00 },
  "gpt-5.6-sol": { input: 4.00, output: 20.00 },
  "gpt-5.6-terra": { input: 2.00, output: 12.00 },
  "gpt-5.6-luna": { input: 0.20, output: 1.20 },
  "gpt-5.5": { input: 5.00, output: 30.00 },
  "gpt-5.4-mini": { input: 0.75, output: 4.50 },
};

export function normalizeModelId(id: string) {
  return Object.hasOwn(LEGACY_MODEL_ID_ALIASES, id) ? LEGACY_MODEL_ID_ALIASES[id] : id;
}

export function findAIModel(id: string): AIModel | undefined {
  const normalizedId = normalizeModelId(id);
  return AI_MODELS.find(m => m.id === normalizedId)
    || AI_MODELS.find(m => m.generatorId === normalizedId)
    || AI_MODELS.find(m => m.id === normalizeModelId(`hybrid-openai-${normalizedId}`));
}

export function getModelById(id: string): AIModel {
  return findAIModel(id) || AI_MODELS[0];
}

export function calculateEstimatedCost(modelId: string, inputTokens: number, outputTokens: number, at: Date = new Date()): number {
  const normalizedId = normalizeModelId(modelId);
  const apiModelId = AI_MODELS.find(model => model.id === normalizedId)?.generatorId || normalizedId;
  const introductoryRate = ['gemini-3.8-flash', 'gemini-3.7-flash'].includes(apiModelId)
    && at.getTime() < Date.parse('2027-01-01T00:00:00Z');
  const pricing = introductoryRate ? { input: 0.75, output: 3.75 } : MODEL_PRICING[apiModelId] || MODEL_PRICING[GEMINI_FALLBACK_LITE_MODEL] || MODEL_PRICING["gemini-2.5-flash-lite"];
  const inputCost = (inputTokens / 1_000_000) * pricing.input;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;
  return inputCost + outputCost;
}

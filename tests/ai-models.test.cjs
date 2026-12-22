const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
function loadTs(file, mocks = {}) {
  const filename = path.resolve(__dirname, '..', file);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const loaded = new Module(filename, module);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  const original = loaded.require.bind(loaded);
  loaded.require = name => Object.hasOwn(mocks, name) ? mocks[name] : original(name);
  loaded._compile(compiled, filename);
  return loaded.exports;
}
const models = loadTs('lib/ai-models.ts');
const interactions = loadTs('lib/nanobanana-interactions.ts');
test('Gemini catalog uses Nano Banana 3 for images without changing explicit legacy IDs', () => {
  for (const model of models.AI_MODELS.filter(model => model.provider === 'gemini')) {
    assert.equal(model.imageModelId, 'gemini-nano-banana-3');
  }
  assert.equal(models.normalizeModelId('gemini-3.1-flash-image'), 'gemini-3.1-flash-image');
});
test('Interactions extracts the last final image and ignores thought and input images', () => {
  const image = { type: 'image', data: 'final', mime_type: 'image/png' };
  assert.deepEqual(interactions.extractInteractionImage({ steps: [
    { type: 'user_input', content: [image] },
    { type: 'model_output', content: [{ type: 'text', text: 'description' }, image] },
    { type: 'thought', content: [{ ...image, data: 'thought' }] },
  ] }), { data: 'final', mimeType: 'image/png' });
  assert.equal(interactions.extractInteractionImage({ steps: [{ type: 'thought', content: [image] }] }), null);
  assert.equal(interactions.extractInteractionImage({ output_image: { data: 'invalid', mime_type: 'text/plain' } }), null);
});
test('Nano Banana 3 sends generation and editing requests through Interactions', async () => {
  const originalFetch = global.fetch;
  const requests = [];
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/interactions');
    assert.equal(options.headers['x-goog-api-key'], 'test-key');
    requests.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ steps: [{ type: 'model_output', content: [{ type: 'image', data: 'result', mime_type: 'image/png' }] }] }) };
  };
  try {
    const configured = loadTs('lib/ai-provider.ts', {
      './ai-models': models, './nanobanana-interactions': interactions, './nanobanana': {},
      '@google/genai': { GoogleGenAI: class { constructor() { throw new Error('Legacy SDK must not be called'); } } },
    });
    const params = { provider: 'gemini', model: models.GEMINI_IMAGE_MODEL, prompt: '日本語 English 简体中文', env: { GEMINI_API_KEY: 'test-key' } };
    assert.deepEqual(await configured.generateAIImage(params), { data: 'result', mimeType: 'image/png' });
    await configured.generateAIImage({ ...params, sourceImage: { data: 'source', mimeType: 'image/jpeg' } });
    await configured.generateAIImage({ ...params, model: 'gemini-nano-banana-2.1' });
    assert.equal(requests[0].model, 'gemini-nano-banana-3');
    assert.equal(requests[2].model, 'gemini-nano-banana-2.1');
    assert.equal(requests[0].store, false);
    assert.deepEqual(requests[0].response_format, { type: 'image', mime_type: 'image/jpeg', image_size: '1K' });
    assert.deepEqual(requests[0].input, [{ type: 'text', text: params.prompt }]);
    assert.deepEqual(requests[1].input[1], { type: 'image', data: 'source', mime_type: 'image/jpeg' });
    global.fetch = async () => ({ ok: false, status: 429 });
    await assert.rejects(configured.generateAIImage(params), error => error.status === 429 && configured.isRetryableAIError(error));
  } finally { global.fetch = originalFetch; }
});
test('explicit legacy image models still use the SDK generation and editing paths', async () => {
  const calls = [];
  const configured = loadTs('lib/ai-provider.ts', {
    './ai-models': models, './nanobanana-interactions': interactions,
    './nanobanana': {
      generateNanobananaImage: async (...args) => { calls.push(['generate', args.at(-1)]); return null; },
      editNanobananaImage: async (...args) => { calls.push(['edit', args.at(-1)]); return null; },
    },
    '@google/genai': { GoogleGenAI: class {} },
  });
  const params = { provider: 'gemini', model: 'gemini-3.1-flash-image', prompt: 'test', env: { GEMINI_API_KEY: 'test-key' } };
  await configured.generateAIImage(params);
  await configured.generateAIImage({ ...params, sourceImage: { data: 'source', mimeType: 'image/png' } });
  assert.deepEqual(calls, [['generate', params.model], ['edit', params.model]]);
});
const provider = loadTs('lib/ai-provider.ts', {
  './nanobanana-interactions': interactions,
  './ai-models': models, './nanobanana': {},
  '@google/genai': { GoogleGenAI: class { models = { generateContent: async () => ({ text: '{}', usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 20, thoughtsTokenCount: 30 } }) }; } },
});
test('default and legacy presets resolve to supported models', () => {
  assert.equal(models.getModelById(models.DEFAULT_MODEL_ID).generatorId, 'gemini-4-hydrogen');
  assert.equal(models.getModelById('hybrid-gemini37-flash').generatorId, 'gemini-3.8-flash');
  assert.equal(models.findAIModel('hybrid-gemini25-pro').generatorId, 'gemini-3.8-flash');
  assert.equal(models.findAIModel('hybrid-gemini2-flash').generatorId, 'gemini-3.5-flash-lite');
  assert.equal(models.findAIModel('hybrid-openai-gpt5.4-mini').provider, 'openai');
  assert.equal(models.findAIModel('gpt-5.4-mini').generatorId, 'gpt-6-luna');
  assert.equal(models.findAIModel('unknown-model'), undefined);
  for (const model of models.AI_MODELS) assert.equal(models.getModelById(model.generatorId).provider, model.provider);
});
test('all selectable text models have explicit pricing', () => {
  for (const model of models.AI_MODELS) assert.ok(models.MODEL_PRICING[model.generatorId], model.generatorId);
  assert.equal(new Set(models.AI_MODELS.map(model => model.id)).size, models.AI_MODELS.length);
});
test('Gemini introductory pricing expires at the documented boundary', () => {
  assert.equal(models.calculateEstimatedCost('gemini-3.8-flash', 1e6, 1e6, new Date('2026-12-31T23:59:59Z')), 4.5);
  assert.equal(models.calculateEstimatedCost('gemini-3.8-flash', 1e6, 1e6, new Date('2027-01-01T00:00:00Z')), 9);
  assert.equal(models.calculateEstimatedCost(models.DEFAULT_MODEL_ID, 1e6, 1e6), 9);
});
test('new OpenAI models use their own rates and provider', () => {
  for (const [model, cost] of [['gpt-6.3-astra', 48], ['gpt-6.2-sol', 12], ['gpt-6.1-terra', 6], ['gpt-6-luna', 0.6]]) {
    assert.equal(provider.inferAIProvider(model), 'openai');
    assert.equal(models.calculateEstimatedCost(model, 1e6, 1e6), cost);
  }
});
test('unavailable models permit fallback, invalid requests and credentials do not', () => {
  for (const status of [404, 408, 429, 503]) {
    assert.equal(provider.isRetryableAIError(new provider.AIProviderError('test', { status })), true);
    assert.equal(provider.isRetryableAIError({ status }), true);
  }
  for (const status of [400, 401, 403]) assert.equal(provider.isRetryableAIError(new provider.AIProviderError('test', { status })), false);
});
test('Gemini usage includes billable thinking tokens', async () => {
  const result = await provider.generateAIText({ model: 'gemini-3.8-flash', prompt: 'JSON', env: { GEMINI_API_KEY: 'test-only' } });
  assert.deepEqual(result.usage, { promptTokens: 10, candidateTokens: 50 });
});
test('all current OpenAI tiers preserve the Responses JSON contract', async () => {
  const originalFetch = global.fetch;
  try {
    for (const model of models.AI_MODELS.filter(entry => entry.provider === 'openai').map(entry => entry.generatorId)) {
      global.fetch = async (url, init) => {
        assert.equal(url, 'https://api.openai.com/v1/responses');
        const body = JSON.parse(init.body);
        assert.equal(body.model, model);
        assert.deepEqual(body.text, { format: { type: 'json_object' } });
        for (const unsupported of ['temperature', 'top_p', 'top_logprobs']) assert.equal(unsupported in body, false);
        return new Response(JSON.stringify({ output: [{ content: [{ type: 'output_text', text: '{"ok":true}' }] }], usage: { input_tokens: 10, output_tokens: 20 } }));
      };
      const result = await provider.generateAIText({ model, prompt: 'Return JSON', env: { OPENAI_API_KEY: 'test-only' } });
      assert.equal(result.text, '{"ok":true}');
      assert.deepEqual(result.usage, { promptTokens: 10, candidateTokens: 20 });
    }
  } finally { global.fetch = originalFetch; }
});

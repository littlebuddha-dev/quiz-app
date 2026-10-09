/* eslint-disable @typescript-eslint/no-require-imports */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
function load(file, mocks = {}) {
  const filename = path.resolve(__dirname, '..', file);
  const mod = new Module(filename, module);
  mod.filename = filename; mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const original = mod.require.bind(mod);
  mod.require = name => Object.hasOwn(mocks, name) ? mocks[name] : original(name);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText, filename);
  return mod.exports;
}
const pages = load('lib/sitemap-pages.ts');
const base = 'https://cue.college';
function route(db, concepts = []) {
  return load('lib/site-sitemap.ts', {
    '@/lib/knowledge-store': {publicConcepts: async () => concepts},
    '@/lib/prisma': {createPrisma: () => db},
    '@/lib/cloudflare': {getCloudflareContext: async () => ({env:{}})},
    '@/lib/site-config': {getSiteUrl: () => base},
    '@/lib/public-collections': {PUBLIC_AGE_GROUPS:[{key:'adult'}]},
    '@/lib/sitemap-pages': pages,
  }).default;
}
test('public entry pages have reciprocal language URLs, stable dates, and exclude private routes', () => {
  const entries = pages.publicStaticSitemap(base);
  assert.equal(entries.length, 16);
  for (const section of ['discover','learn','library']) {
    for (const locale of pages.SITEMAP_LOCALES) {
      const entry = entries.find(e => e.url === pages.homePageUrl(base,section,locale));
      assert.ok(entry);
      assert.equal(entry.alternates.languages[locale === 'zh' ? 'zh-CN' : locale], entry.url);
      assert.equal(Object.keys(entry.alternates.languages).length, 3);
    }
  }
  assert.ok(entries.every(e => !e.lastModified));
  assert.ok(entries.every(e => !/\/courses|\/admin|\/analysis|\/sign-/.test(e.url)));
  assert.equal(new Set(entries.map(e => e.url)).size, entries.length);
});
test('the complete catalog is included beyond the old 5000-quiz limit with actual record dates', async () => {
  const date = new Date('2026-10-01T12:00:00Z');
  const quizRows = Array.from({length:5001}, (_, i) => ({id:`q${i}`,updatedAt:date,createdAt:date}));
  const query = async args => {assert.equal(args.take, undefined);return quizRows;};
  const entries = await route({quiz:{findMany:query},channel:{findMany:async()=>[]},category:{findMany:async()=>[{id:'math',updatedAt:date}]}}, [{slug:'published-topic'}])();
  assert.equal(entries.filter(e => e.url.includes('/watch/')).length,5001);
  assert.equal(entries.find(e => e.url.endsWith('/watch/q5000')).lastModified,date);
  const concepts = entries.filter(e => e.url.includes('/concepts/'));
  assert.equal(concepts.length,3);
  assert.ok(concepts.every(e => !e.lastModified && Object.keys(e.alternates.languages).length === 3));
  assert.equal(entries.find(e => e.url.endsWith('/category/math')).lastModified,date);
});
test('database failure is surfaced instead of serving a successful incomplete sitemap', async () => {
  const fail = async () => {throw new Error('database unavailable');};
  await assert.rejects(route({quiz:{findMany:fail},channel:{findMany:async()=>[]},category:{findMany:async()=>[]}})(),/database unavailable/);
});

test('XML escapes query separators and language attributes exactly once', () => {
  const {serializeSitemap} = load('lib/sitemap-xml.ts');
  const xml = serializeSitemap(pages.publicStaticSitemap(base));
  assert.ok(xml.includes('<loc>https://cue.college/?mode=learn&amp;lang=ja</loc>'));
  assert.ok(xml.includes('hreflang="zh-CN" href="https://cue.college/?library=1&amp;lang=zh"'));
  assert.ok(!xml.includes('&amp;amp;'));
  assert.throws(() => serializeSitemap([{url:base,lastModified:'bad date'}]), /Invalid/);
});

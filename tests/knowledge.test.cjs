const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const { PrismaClient } = require('@prisma/client');
function load(file, mocks = {}) {
  const filename = path.resolve(__dirname, '..', file);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = new Module(filename, module); mod.filename = filename; mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const original = mod.require.bind(mod); mod.require = name => Object.hasOwn(mocks, name) ? mocks[name] : original(name);
  mod._compile(compiled, filename); return mod.exports;
}
const model = load('lib/knowledge-model.ts', { './concepts': load('lib/concepts.ts') });
const store = load('lib/knowledge-store.ts', { './knowledge-model': model });
const clone = value => structuredClone(value);
const fresh = () => ({...clone(model.seedConcepts[0]), slug:'test-concept', prerequisiteSlugs:[], relatedSlugs:[], quizIds:[]});
async function database(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cue-concept-test-'));
  const db = new PrismaClient({datasources:{db:{url:`file:${dir}/test.db`}}});
  try {
    await db.$executeRawUnsafe('CREATE TABLE Setting (key TEXT PRIMARY KEY, value TEXT NOT NULL, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)');
    await db.$executeRawUnsafe('CREATE TABLE Quiz (id TEXT PRIMARY KEY)');
    await fn(db);
  } finally { await db.$disconnect(); fs.rmSync(dir,{recursive:true,force:true}); }
}
test('malformed input produces validation errors rather than throwing', () => {
  for (const value of [null,{},[],{...fresh(),answers:[null,3,{}]},{...fresh(),relatedSlugs:{}},{...fresh(),sources:[null]}]) assert.ok(model.validateConcept(value,true).length);
  assert.ok(model.validateConcept({...fresh(),imageUrl:'javascript:alert(1)'}).length);
  assert.ok(model.validateConcept({...fresh(),audioUrl:'//evil.test/a.mp3'}).length);
  assert.equal(model.safeMediaUrl('/uploads/managed/2026/a.png'),true);
  assert.equal(model.validateConcept(fresh(),true).length,0);
});
test('publication requires all languages, distinct answers, sources, and acyclic prerequisites',()=>{
  const c=fresh();c.levels[3].zh='';assert.ok(model.validateConcept(c,true).includes('levels.3.zh'));
  c.levels[3].zh='内容';c.answers[1].ja=c.answers[0].ja;assert.ok(model.validateConcept(c,true).includes('answers.distinct.ja'));
  const mass=clone(model.seedConcepts.find(c=>c.slug==='mass'));mass.prerequisiteSlugs=['gravity'];
  assert.ok(model.publicationIssues(mass,model.seedConcepts.map(model.seedRecord)).includes('prerequisites.cycle'));
});
test('real SQLite draft → publish → edit → restore preserves published snapshot and history',()=>database(async db=>{
  const draft=fresh();
  let r=await store.writeConcept(db,{action:'save',draft,version:0,create:true},'editor');
  assert.equal(r.version,1);assert.equal((await store.publicConcepts(db)).some(c=>c.slug===draft.slug),false);
  await assert.rejects(store.writeConcept(db,{action:'publish',draft,version:1},'editor'),e=>e.code==='REVIEW_REQUIRED');
  r=await store.writeConcept(db,{action:'publish',draft,version:1,reviewed:true},'editor');
  const edited=clone(draft);edited.title.ja='変更済み';
  r=await store.writeConcept(db,{action:'save',draft:edited,version:r.version},'editor');
  assert.equal((await store.publicConcepts(db)).find(c=>c.slug===draft.slug).title.ja,draft.title.ja);
  await assert.rejects(store.writeConcept(db,{action:'save',draft,version:1},'other'),e=>e.code==='CONFLICT');
  r=await store.writeConcept(db,{action:'restore',draft:edited,version:r.version,restoreVersion:2},'editor');
  assert.equal(r.draft.title.ja,draft.title.ja);assert.deepEqual(r.published,draft);assert.equal(r.history.at(-1).actor,'editor');
  r=await store.writeConcept(db,{action:'archive',draft:r.draft,version:r.version},'editor');
  assert.equal(r.archived,true);assert.equal((await store.publicConcepts(db)).some(c=>c.slug===draft.slug),false);
  r=await store.writeConcept(db,{action:'save',draft:r.draft,version:r.version},'editor');
  assert.equal(r.archived,false);assert.equal(r.published,null);
}));
test('seed overlays do not reappear after unpublishing and dependencies prevent unsafe removal',()=>database(async db=>{
  const orbit=clone(model.seedConcepts.find(c=>c.slug==='orbits'));
  await store.writeConcept(db,{action:'unpublish',draft:orbit,version:0},'editor');
  assert.equal((await store.publicConcepts(db)).some(c=>c.slug==='orbits'),false);
  const mass=clone(model.seedConcepts.find(c=>c.slug==='mass'));
  await assert.rejects(store.writeConcept(db,{action:'archive',draft:mass,version:0},'editor'),e=>e.code==='DEPENDENTS');
}));
test('missing quizzes and duplicate creates are rejected; links persist after validated publication',()=>database(async db=>{
  const draft=fresh();draft.quizIds=['missing'];
  const r=await store.writeConcept(db,{action:'save',draft,version:0,create:true},'editor');
  await assert.rejects(store.writeConcept(db,{action:'publish',draft,version:r.version,reviewed:true},'editor'),e=>e.issues.includes('quizIds.missing'));
  await assert.rejects(store.writeConcept(db,{action:'save',draft,version:0,create:true},'editor'),e=>e.code==='SLUG_EXISTS');
  await db.$executeRawUnsafe('INSERT INTO Quiz (id) VALUES (?)','missing');
  const published=await store.writeConcept(db,{action:'publish',draft,version:r.version,reviewed:true},'editor');
  assert.deepEqual(published.published.quizIds,['missing']);
}));
test('API rejects unauthorized requests before reading or mutating storage',async()=>{
  const response=load('lib/knowledge-response.ts',{'./knowledge-store':store});
  for (const status of [401,403]) {
    const route=load('app/api/admin/concepts/route.ts',{
      '@/lib/knowledge-store':store,'@/lib/knowledge-response':response,
      '@/lib/knowledge-auth':{requireKnowledgeAdmin:async()=>{throw new store.KnowledgeError('DENIED',status);}},
      '@/lib/prisma':{prisma:new Proxy({}, {get(){throw new Error('DB must not be accessed');}})},'next/cache':{revalidatePath(){}},
    });
    assert.equal((await route.GET({})).status,status);
    assert.equal((await route.POST({})).status,status);
  }
});
test('AI draft keeps editorial links and media and refuses malformed provider output',async()=>{
  const response=load('lib/knowledge-response.ts',{'./knowledge-store':store});
  let output=JSON.stringify({...fresh(),quizIds:['injected'],sources:[{url:'https://untrusted.test',label:'invented'}]});
  let calls=0, logged=0, exceeded=false;
  const route=load('app/api/admin/concepts/generate/route.ts',{
    '@/lib/knowledge-auth':{requireKnowledgeAdmin:async()=>({id:'admin'})},'@/lib/knowledge-store':store,'@/lib/knowledge-response':response,
    '@/lib/prisma':{prisma:{}},'@/lib/knowledge-model':model,
    '@/lib/ai-models':{DEFAULT_MODEL_ID:'configured-model',getModelById:()=>({generatorId:'configured-model'})},
    '@/lib/ai-usage':{checkApiBudget:async()=>({exceeded}),logApiUsage:async()=>{logged++;}},
    '@/lib/ai-provider':{hasAnyAIProvider:()=>true,generateAIText:async()=>{calls++;return{text:output,model:'configured-model',usage:{promptTokens:1,candidateTokens:1}};}},
  });
  const req=()=>new Request('http://localhost/api/admin/concepts/generate',{method:'POST',body:JSON.stringify({draft:fresh()})});
  const result=await route.POST(req());assert.equal(result.status,200);const data=await result.json();assert.deepEqual(data.concept.quizIds,[]);assert.deepEqual(data.concept.sources,fresh().sources);assert.equal(logged,1);
  output='not json';assert.equal((await route.POST(req())).status,502);
  exceeded=true;assert.equal((await route.POST(req())).status,429);assert.equal(calls,2);
});
test('learning order places published prerequisites before dependent concepts',()=>{
  const ordered=model.learningOrder([...model.seedConcepts].reverse());
  assert.ok(ordered.findIndex(c=>c.slug==='mass')<ordered.findIndex(c=>c.slug==='gravity'));
  assert.ok(ordered.findIndex(c=>c.slug==='gravity')<ordered.findIndex(c=>c.slug==='orbits'));
});

/* eslint-disable @typescript-eslint/no-require-imports -- Node CommonJS harness loads isolated TypeScript modules. */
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
const model = load('lib/knowledge-model.ts', { './concepts': load('lib/concepts.ts'), './learning-seeds': load('lib/learning-seeds.ts') });
const quality = load('lib/concept-quality.ts', { './knowledge-model': model });
const authoring = load('lib/concept-authoring.ts', { './knowledge-model': model, './concept-quality': quality });
const visual = load('lib/concept-visual.ts', { './knowledge-model': model });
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
  const publicEntry=(await store.publicConcepts(db)).find(c=>c.slug===draft.slug);
  assert.equal(Object.hasOwn(publicEntry.sources[0],'evidence'),false);
  assert.ok(published.draft.sources[0].evidence);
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
    '@/lib/prisma':{prisma:{}},'@/lib/knowledge-model':model,'@/lib/concept-authoring':authoring,
    '@/lib/ai-models':{AI_MODELS:[{id:'configured-model',generatorId:'configured-model',provider:'gemini'}]},
    '@/lib/ai-usage':{checkApiBudget:async()=>({exceeded}),logApiUsage:async()=>{logged++;}},
    '@/lib/ai-provider':{hasAIProvider:()=>true,generateAIText:async({prompt})=>{calls++;return{text:prompt.startsWith('Review')?JSON.stringify({verdict:'ready_for_editor',summary:{ja:'確認してください',en:'Review required',zh:'请核查'},issues:[]}):output,model:'configured-model',usage:{promptTokens:1,candidateTokens:1}};}},
  });
  const req=()=>new Request('http://localhost/api/admin/concepts/generate',{method:'POST',body:JSON.stringify({draft:fresh()})});
  const result=await route.POST(req());assert.equal(result.status,200);const data=await result.json();assert.deepEqual(data.concept.quizIds,[]);assert.deepEqual(data.concept.sources,fresh().sources);assert.equal(logged,2);assert.equal(data.review.verdict,'revise');assert.ok(data.review.issues.some(i=>i.field==='sources'));
  output='not json';assert.equal((await route.POST(req())).status,502);
  exceeded=true;assert.equal((await route.POST(req())).status,429);assert.equal(calls,3);
});
test('learning design is optional for legacy records and complete in all new starter concepts',()=>{
  const legacy=fresh();delete legacy.learning;delete legacy.sources[0].evidence;
  assert.deepEqual(model.validateConcept(legacy,true),[]);
  for(const seed of model.seedConcepts) assert.deepEqual(model.validateConcept(seed,true),[],seed.slug);
  const c=fresh();c.learning.answerExplanations[1].zh='';assert.ok(model.validateConcept(c,true).includes('learning.answerExplanations.1.zh'));
  assert.ok(model.validateConcept({...fresh(),learning:null},true).length);
  assert.ok(model.validateConcept({...fresh(),sources:[{label:'Source',url:'https://example.com',evidence:3}]}).length);
});
test('review checks cannot silently mark critical errors as ready, and never overwrite content',async()=>{
  const summary={ja:'要修正',en:'Revise',zh:'需修改'};
  const report={verdict:'ready_for_editor',summary,issues:[{field:'correct',severity:'error',message:summary}]};
  const original=fresh();let calls=0;
  const result=await authoring.authorConcept(original,async(stage)=>{calls++;assert.equal(stage,'review');return JSON.stringify(report);},'review');
  assert.equal(result.review.verdict,'revise');assert.equal(calls,1);assert.deepEqual(result.concept,original);
  await assert.rejects(authoring.authorConcept(original,async()=>'{"verdict":"ready_for_editor"}','review'));
});
test('linked legacy quizzes inform authoring without becoming sources or changing links',async()=>{
  const draft=fresh();draft.quizIds=['legacy-quiz'];
  const context=[{id:'legacy-quiz',translations:[{locale:'ja',title:'既存の重力問題',question:'質量を2倍にしたら？',explanation:'半径を固定する。'}]}];
  const stages=[];
  const result=await authoring.authorConcept(draft,async(stage,prompt,instructions)=>{
    stages.push(stage);assert.ok(instructions.includes('legacy-quiz'));assert.ok(instructions.includes('not factual sources'));
    return stage==='draft'?JSON.stringify(draft):JSON.stringify({verdict:'ready_for_editor',summary:{ja:'確認',en:'Review',zh:'核查'},issues:[]});
  },'draft',context);
  assert.deepEqual(stages,['draft','review']);assert.deepEqual(result.concept.quizIds,['legacy-quiz']);assert.deepEqual(result.concept.sources,draft.sources);
});
test('generation requires evidence and rechecks the budget before review',async()=>{
  let budgetCalls=0,aiCalls=0;
  const response=load('lib/knowledge-response.ts',{'./knowledge-store':store});
  const route=load('app/api/admin/concepts/generate/route.ts',{
    '@/lib/knowledge-auth':{requireKnowledgeAdmin:async()=>({id:'admin'})},'@/lib/knowledge-store':store,'@/lib/knowledge-response':response,
    '@/lib/prisma':{prisma:{}},'@/lib/knowledge-model':model,'@/lib/concept-authoring':authoring,
    '@/lib/ai-models':{AI_MODELS:[{id:'gemini',generatorId:'gemini',provider:'gemini'},{id:'openai',generatorId:'openai',provider:'openai'}]},
    '@/lib/ai-usage':{checkApiBudget:async()=>({exceeded:++budgetCalls>1}),logApiUsage:async()=>{}},
    '@/lib/ai-provider':{hasAIProvider:p=>p==='openai',generateAIText:async({model})=>{assert.equal(model,'openai');aiCalls++;return{text:JSON.stringify(fresh()),model,usage:{promptTokens:1,candidateTokens:1}};}},
  });
  const req=draft=>new Request('http://localhost',{method:'POST',body:JSON.stringify({draft})});
  const without=fresh();delete without.sources[0].evidence;
  assert.equal((await route.POST(req(without))).status,422);assert.equal(aiCalls,0);
  assert.equal((await route.POST(req(fresh()))).status,429);assert.equal(aiCalls,1);assert.equal(budgetCalls,2);
});
test('learning order places published prerequisites before dependent concepts',()=>{
  const ordered=model.learningOrder([...model.seedConcepts].reverse());
  assert.ok(ordered.findIndex(c=>c.slug==='mass')<ordered.findIndex(c=>c.slug==='gravity'));
  assert.ok(ordered.findIndex(c=>c.slug==='gravity')<ordered.findIndex(c=>c.slug==='orbits'));
});

test('unified discovery searches all languages and normalized text without shipping answer content', () => {
  const discovery = load('lib/content-discovery.ts');
  const summaries = discovery.summarizeConcepts(model.seedConcepts);
  assert.deepEqual(discovery.searchConcepts(summaries, ' ＧＲＡＶＩＴＹ ').map(c=>c.slug), ['gravity']);
  assert.ok(discovery.searchConcepts(summaries, '重力').some(c=>c.slug==='gravity'));
  assert.equal(discovery.searchConcepts(summaries, 'does not exist').length, 0);
  assert.equal(discovery.searchConcepts(summaries, '').length, summaries.length);
  assert.equal(Object.hasOwn(summaries[0], 'correct'), false);
  assert.equal(Object.hasOwn(summaries[0], 'answers'), false);
});
test('quiz previews keep the requested translation with a deterministic fallback', () => {
  const discovery = load('lib/content-discovery.ts');
  const quiz = {translations:[{locale:'ja',title:'日本語'},{locale:'en',title:'English'}]};
  assert.equal(discovery.quizPreviewTitle(quiz,'en').title, 'English');
  assert.equal(discovery.quizPreviewTitle(quiz,'zh').title, '日本語');
  assert.equal(discovery.quizPreviewTitle({translations:[]},'ja'), undefined);
});

const discovery = load('lib/discovery.ts', { './knowledge-model': model });
test('next topic follows prerequisites and meaningful connections before unrelated domains',()=>{
  assert.equal(discovery.nextConcept(model.seedConcepts,[],'gravity').slug,'mass');
  assert.equal(discovery.nextConcept(model.seedConcepts,['mass'],'gravity').slug,'orbits');
  assert.equal(discovery.nextConcept(model.seedConcepts,[],'photosynthesis').slug,'mass');
  assert.equal(discovery.nextConcept(model.seedConcepts,model.seedConcepts.map(c=>c.slug),'photosynthesis'),undefined);
});
test('daily archive selection is stable and changes at the Japan date boundary', () => {
  const before = discovery.discoveryDay(new Date('2026-09-13T14:59:59Z'));
  const after = discovery.discoveryDay(new Date('2026-09-13T15:00:00Z'));
  assert.equal(after, before + 1);
  assert.notEqual(discovery.dailyIndex(before, 9), discovery.dailyIndex(after, 9));
  assert.equal(discovery.dailyIndex(after, 0), 0);
  assert.equal(new Set(Array.from({length:9}, (_, i) => discovery.dailyIndex(after+i,9))).size,9);
});
test('reading progress tolerates broken storage and ignores unpublished or removed topics', () => {
  for (const raw of ['', 'null', 'invalid', '{"completed":42}', '[]']) assert.deepEqual(discovery.parseReadingProgress(raw), {completed:[],last:null});
  const progress = discovery.parseReadingProgress(JSON.stringify({completed:['mass','mass','removed',null,'../../admin'],last:'removed'}));
  const journey = discovery.readingJourney(model.seedConcepts, progress);
  assert.equal(journey.completed, 1);
  assert.equal(journey.next.slug, 'gravity');
  assert.equal(discovery.readingJourney(model.seedConcepts, {completed:[],last:'gravity'}).next.slug,'gravity');
  assert.equal(discovery.readingJourney(model.seedConcepts, {completed:model.seedConcepts.map(c=>c.slug),last:'mass'}).next,undefined);
  assert.equal(discovery.readingJourney([],progress).completed,0);
});
const daily = load('lib/daily-quiz.ts', { './discovery': discovery });
test('daily quiz uses the archive and safely handles a small or empty catalog', async () => {
  const calls = [];
  const db = { quiz: { count: async args => { calls.push(args); return args.where.id.notIn.length ? 0 : 2; }, findFirst: async args => { calls.push(args); return {id:'available'}; } } };
  assert.deepEqual(await daily.dailyQuiz(db,['new'],new Date('2026-09-14T00:00:00Z')), {id:'available'});
  assert.deepEqual(calls[0].where.id.notIn,['new']);
  assert.deepEqual(calls[2].where.id.notIn,[]);
  assert.deepEqual(calls[2].where.translations,{some:{}});
  assert.ok(calls[2].skip >= 0 && calls[2].skip < 2);
  assert.equal(await daily.dailyQuiz({quiz:{count:async()=>0}},[]), null);
});

test('claim evidence must be an actual quote; unsupported claims cannot be marked ready',async()=>{
  const draft=fresh(), summary={ja:'確認',en:'Check',zh:'核查'};
  const report={verdict:'ready_for_editor',summary,issues:[],claims:[
    {claim:summary,sourceIndex:0,quote:draft.sources[0].evidence,status:'supported'},
    {claim:summary,sourceIndex:0,quote:'Invented source quote',status:'supported'},
    {claim:summary,sourceIndex:19,quote:'Missing source',status:'supported'},
  ]};
  const result=await authoring.authorConcept(draft,async()=>JSON.stringify(report),'review');
  assert.equal(result.review.verdict,'revise');
  assert.equal(result.review.claims[0].status,'supported');
  assert.equal(result.review.claims[1].status,'uncertain');
  assert.equal(result.review.claims[1].quote,'');
  assert.equal(result.review.claims[2].sourceIndex,null);
  assert.deepEqual(result.concept,draft);
  assert.throws(()=>authoring.parseReview(JSON.stringify({...report,claims:[{...report.claims[0],sourceIndex:'0'}]})));
});
test('revision consumes feedback, runs review again and preserves editorial media metadata',async()=>{
  const draft=fresh();draft.imageAlt={ja:'画像',en:'Image',zh:'图片'};draft.imageCaption={ja:'説明',en:'Caption',zh:'说明'};
  const summary={ja:'単位を確認',en:'Check units',zh:'检查单位'};
  const review={verdict:'revise',summary,issues:[{field:'formula',severity:'error',message:summary}]};
  const stages=[];
  const result=await authoring.authorConcept(draft,async(stage,prompt,system)=>{
    stages.push(stage);assert.match(system,/Check units/);assert.match(system,/everyday example/);
    return JSON.stringify(stage==='draft'?{...draft,imageAlt:{ja:'wrong'},imageUrl:'https://wrong.test/new.png',sources:[]}:{...review,issues:[],claims:[{claim:summary,sourceIndex:0,quote:draft.sources[0].evidence,status:'supported'}]});
  },'revise',[],review,'Use an everyday example');
  assert.deepEqual(stages,['draft','review']);assert.deepEqual(result.concept.imageAlt,draft.imageAlt);assert.equal(result.concept.imageUrl,draft.imageUrl);assert.deepEqual(result.concept.sources,draft.sources);
});
test('optional image descriptions round-trip and require all languages for publication',()=>database(async db=>{
  const draft=fresh();draft.imageUrl='/knowledge/photosynthesis-botanical.png';draft.imageAlt={ja:'葉',en:'Leaves',zh:'叶片'};draft.imageCaption={ja:'模式図',en:'Illustration',zh:'示意图'};
  let r=await store.writeConcept(db,{action:'save',draft,version:0,create:true},'editor');
  r=await store.writeConcept(db,{action:'publish',draft,version:r.version,reviewed:true},'editor');
  assert.deepEqual(r.published.imageCaption,draft.imageCaption);
  draft.imageAlt.zh='';assert.ok(model.validateConcept(draft,true).includes('imageAlt.zh'));
}));
test('visual API authenticates, validates, budgets and preserves candidates when review fails',async()=>{
  const local={ja:'植物の場面',en:'A botanical scene',zh:'植物场景'};
  const plan={scene:local,accuracy:local,alt:local,caption:local,prompt:'A botanical illustration with accurate leaves and roots, no text.'};
  const response=load('lib/knowledge-response.ts',{'./knowledge-store':store});
  let forbidden=false, exceeded=false, imageCalls=0, stored=0, reviewFails=false;
  const logs=[];
  const route=load('app/api/admin/concepts/visual/route.ts',{
    '@/lib/knowledge-auth':{requireKnowledgeAdmin:async()=>{if(forbidden)throw new store.KnowledgeError('FORBIDDEN',403);}},
    '@/lib/knowledge-store':store,'@/lib/knowledge-response':response,'@/lib/prisma':{prisma:{}},
    '@/lib/knowledge-model':model,'@/lib/concept-authoring':authoring,'@/lib/concept-visual':visual,
    '@/lib/ai-models':{AI_MODELS:[{id:'gemini',provider:'gemini',generatorId:'text',imageModelId:'image'}]},
    '@/lib/ai-usage':{checkApiBudget:async()=>({exceeded,currentUsage:0,limit:10}),logApiUsage:async(_,entry)=>logs.push(entry)},
    '@/lib/image-storage':{storeImageBuffer:async()=>{stored++;return{publicPath:'/uploads/managed/test.jpg'};}},
    '@/lib/ai-provider':{hasAIProvider:()=>true,generateAIImage:async()=>{imageCalls++;return{data:Buffer.from([255,216,255,0]).toString('base64'),mimeType:'image/jpeg'};},generateAIText:async({image})=>{if(image&&reviewFails)throw Error('Unavailable');return{text:JSON.stringify(image?{verdict:'ready_for_editor',summary:local,issues:[]}:plan),model:'text',usage:{promptTokens:10,candidateTokens:20}};}},
  });
  const req=(mode,extra={})=>new Request('http://localhost',{method:'POST',body:JSON.stringify({draft:fresh(),mode,style:'gouache',plan,...extra})});
  forbidden=true;assert.equal((await route.POST({text:()=>{throw Error('must not read body');}})).status,403);forbidden=false;
  assert.equal((await route.POST(req('plan'))).status,200);
  assert.equal((await route.POST(req('image',{plan:{}}))).status,422);assert.equal(imageCalls,0);
  exceeded=true;assert.equal((await route.POST(req('image'))).status,429);assert.equal(imageCalls,0);exceeded=false;
  const data=await (await route.POST(req('image'))).json();assert.equal(data.imageUrl,'/uploads/managed/test.jpg');assert.equal(data.review.verdict,'ready_for_editor');
  reviewFails=true;const preserved=await (await route.POST(req('image'))).json();assert.equal(preserved.imageUrl,data.imageUrl);assert.equal(preserved.review,null);assert.equal(preserved.reviewError,'IMAGE_REVIEW_UNAVAILABLE');assert.equal(stored,2);
  assert.ok(logs.some(e=>e.purpose==='CONCEPT_IMAGE_ESTIMATE'&&e.estimatedCost===0.25));
  assert.throws(()=>visual.parseVisualPlan({...plan,alt:{ja:'画像'}}));
});

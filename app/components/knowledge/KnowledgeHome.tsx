'use client';
/* Managed and external editorial media retain their URLs; no remote image proxy is required. */
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import Link from 'next/link';
import { DOMAINS, learningOrder, type KnowledgeConcept } from '@/lib/knowledge-model';
import { usePreferredLocale } from '@/app/hooks/usePreferredLocale';
import KnowledgeShell, { Arrow } from './KnowledgeShell';
import { QuizCollection } from './ContentCollection';
import { quizPreviewTitle, type QuizPreview } from '@/lib/content-discovery';
import DailyDiscovery from '../discovery/DailyDiscovery';
import ReadingJourney from '../discovery/ReadingJourney';
import discoveryStyles from '../discovery/discovery.module.css';
import GravityLab from './GravityLab';
import styles from './knowledge.module.css';
const copy = {
 ja:{heading:'世界は、問いで広がる。',sub:'気になることから、つながる知識へ。',question:['もし地球の質量が、','2倍になったら？'],desc:'重力を変えて、世界の変化を見てみよう。',cta:'重力を探究する',small:'触って、気づいて、理解する。\nクイズは、その先の理解を確かめるために。',related:'ひとつの疑問から、深く。',learn:'つながりをたどって、理解する。',learnSub:'ひとつずつ、自分の深さで。前提知識から理解を積み上げよう。',reference:'知りたいことに、立ち戻る。',refSub:'定義・数式・出典を、ひとつの場所に。',search:'解説を検索',empty:'一致する解説はありません。キーワードを変えてみてください。',path:'知識の学習パス',all:'すべての解説',start:'順番に学ぶ'},
 en:{heading:'A question opens a world.',sub:'Follow your curiosity. Connect your knowledge.',question:['What if Earth had','twice the mass?'],desc:'Change gravity. See what happens to the world.',cta:'Explore gravity',small:'Try it. Notice it. Understand it.\nThen check what you have learned.',related:'One question. A deeper understanding.',learn:'Follow the connections.',learnSub:'One idea at a time, at your own depth. Start with the prerequisites.',reference:'Return to what you want to know.',refSub:'Definitions, equations and sources, together.',search:'Search concepts',empty:'No concepts to display.',path:'Your knowledge path',all:'All concepts',start:'Start learning'},
 zh:{heading:'一个问题，打开一个世界。',sub:'从好奇出发，让知识彼此相连。',question:['如果地球的质量','变成两倍呢？'],desc:'改变引力，看看世界会有什么变化。',cta:'探索引力',small:'动手、发现、理解。\n然后用测验检验你的理解。',related:'从一个问题，深入理解。',learn:'沿着联系，逐步理解。',learnSub:'一步一步，以适合自己的深度学习。从基础知识开始。',reference:'回到你想了解的知识。',refSub:'定义、公式与来源，汇集一处。',search:'搜索概念',empty:'没有可显示的概念。',path:'知识学习路径',all:'全部概念',start:'开始学习'},
};
export default function KnowledgeHome({mode='discover', concepts, quizzes, dailyQuiz}:{mode?:string; concepts: KnowledgeConcept[]; quizzes: QuizPreview[]; dailyQuiz?: QuizPreview | null}) {
 const {locale}=usePreferredLocale(); const t=copy[locale]; const [query,setQuery]=useState(''); const [domain,setDomain]=useState('all');
 const entries=(mode==='learn'?learningOrder(concepts):concepts).filter(c=>domain==='all'||c.domain===domain); const feature=concepts.find(c=>c.featured) ?? concepts[0];
 const filtered=entries.filter(c=>mode!=='reference'||Object.values(c.title).some(s=>s.toLowerCase().includes(query.trim().toLowerCase()))||c.summary[locale].toLowerCase().includes(query.trim().toLowerCase()));
 const discover = mode === 'discover';
 const daily = dailyQuiz && quizPreviewTitle(dailyQuiz, locale)?.title ? dailyQuiz : null;
 const recent = quizzes.filter(quiz => quiz.id !== daily?.id);
 const quizList = (
   <QuizCollection
     quizzes={discover ? recent : quizzes}
     concepts={concepts}
     locale={locale}
     title={({ja:'新着クイズ',en:'Latest quizzes',zh:'最新测验'})[locale]}
     compact={discover}
   />
 );

 return <KnowledgeShell mode={mode}>
   <main className={styles.main}>
     {discover ? (
       <>
         {daily ? <DailyDiscovery quiz={daily} locale={locale}/> : <h1>{t.heading}</h1>}
         {recent.length > 0 || !daily ? quizList : null}
         <div className={styles.journey}>
           <span>{t.heading}</span>
           <Link href={`/?mode=learn&lang=${locale}`}>{({ja:'解説から学ぶ',en:'Start with a topic',zh:'从知识开始'})[locale]} →</Link>
         </div>
       </>
     ) : (
       <div className={styles.intro}>
         <h1>{mode === 'learn' ? t.learn : t.reference}</h1>
         <p>{mode === 'learn' ? t.learnSub : t.refSub}</p>
       </div>
     )}
     {mode==='discover' && feature?<div className={styles.feature}><div className={styles.featureCopy}><h2>{(feature.hook[locale] === t.question.join(locale === 'en' ? ' ' : '') ? t.question : (feature.hook[locale] || feature.title[locale]).split(/(?<=[、，])/)).map((part,i)=><span key={i}>{part}</span>)}</h2><p>{feature.summary[locale].split(/(?<=[、，])/).map(part=><span className={styles.headingPart} key={part}>{part}</span>)}</p><Link className={styles.primary} href={`/concepts/${feature.slug}?lang=${locale}`}>{({ja:`${feature.title[locale]}の解説を読む`,en:`Explore ${feature.title[locale]}`,zh:`阅读${feature.title[locale]}的解说`})[locale]}<Arrow/></Link><p className={styles.aside}>{t.small}</p></div>{feature.simulation==='gravity'?<GravityLab locale={locale}/>:feature.imageUrl?<img loading="lazy" decoding="async" className={styles.conceptImage} src={feature.imageUrl} alt={feature.title[locale]}/>:<div className={styles.featureCopy}><p>{feature.levels[0][locale]}</p></div>}</div>:mode==='reference'?<div className={styles.search}><label htmlFor="concept-search">{t.search}</label><input id="concept-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t.search}/></div>:mode==='learn'?<div className={styles.pathIntro}><p>{({ja:'番号順でも、気になるテーマからでも。好きなところから始められます。',en:'Follow the order, or choose a topic that catches your eye.',zh:'可以按顺序学习，也可以从感兴趣的主题开始。'})[locale]}</p>{entries[0]?<Link className={styles.primary} href={`/concepts/${entries[0].slug}?lang=${locale}`}>{t.start}<Arrow/></Link>:null}</div>:null}<section className={mode === 'discover' ? `${styles.catalog} ${styles.discoveryCatalog}` : styles.catalog}><label className={styles.domainFilter}>{({ja:'解説の分野',en:'Topic domain',zh:'知识领域'})[locale]}<select value={domain} onChange={e=>setDomain(e.target.value)}><option value="all">{({ja:'すべて',en:'All',zh:'全部'})[locale]}</option>{DOMAINS.map((d,i)=>concepts.some(c=>c.domain===d) ? <option key={d} value={d}>{({ja:['宇宙','生命','人間','社会','数','言葉','物質','技術','芸術','地球'],en:['Space','Life','Human','Society','Math','Language','Matter','Technology','Art','Earth'],zh:['宇宙','生命','人类','社会','数学','语言','物质','技术','艺术','地球']})[locale][i]}</option> : null)}</select></label><h2>{mode==='discover'?t.related:mode==='learn'?t.path:t.all}</h2>{filtered.map((c,i)=><Link key={c.slug} className={styles.row} href={`/concepts/${c.slug}?lang=${locale}`}><span className={styles.number}>{String(i+1).padStart(2,'0')}</span><h3>{c.title[locale]}</h3><p>{c.summary[locale]}</p>{mode==='reference'?<code>{c.formula}</code>:null}<Arrow/></Link>)}{filtered.length===0?<p role="status" className={styles.empty}>{t.empty}</p>:null}</section>
     <div className={discoveryStyles.readingSlot}>
       <ReadingJourney catalog={concepts} locale={locale}/>
     </div>
     {!discover && quizList}
   </main>
 </KnowledgeShell>;
}

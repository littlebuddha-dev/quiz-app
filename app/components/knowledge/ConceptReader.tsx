'use client';
/* Managed and external editorial media retain their URLs; no remote image proxy is required. */
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import Link from 'next/link';
import type { KnowledgeConcept } from '@/lib/knowledge-model';
import { usePreferredLocale } from '@/app/hooks/usePreferredLocale';
import KnowledgeShell, {Arrow} from './KnowledgeShell';
import GravityLab from './GravityLab';
import styles from './knowledge.module.css';
const copy={
 ja:{back:'すべてのConcept',depth:'理解の深さ',levels:['直感','標準','発展','専門'],read:'読む・理解する',check:'理解を確かめる',correct:'正解です。',wrong:'もう一度、説明と実験を振り返ってみましょう。',source:'出典・参考文献',related:'つながっている知識',experiment:'操作して確かめる',note:'この確認問題は練習用です。XP・学習履歴には加算されません。',retry:'もう一度解く'},
 en:{back:'All concepts',depth:'Depth of understanding',levels:['Simple','Standard','Advanced','Expert'],read:'Read & understand',check:'Check your understanding',correct:'That’s right.',wrong:'Revisit the explanation and experiment, then try again.',source:'Sources & further reading',related:'Connected knowledge',experiment:'Try the experiment',note:'This practice check does not award XP or update your learning history.',retry:'Try again'},
 zh:{back:'全部概念',depth:'理解深度',levels:['直观','标准','进阶','专业'],read:'阅读与理解',check:'检验理解',correct:'回答正确。',wrong:'回顾解释与实验，再试一次。',source:'来源与参考文献',related:'相连的知识',experiment:'动手验证',note:'此练习题不计入经验值或学习记录。',retry:'再试一次'},
};
export default function ConceptReader({concept: c, catalog, linkedQuizzes = []}:{concept: KnowledgeConcept; catalog: KnowledgeConcept[]; linkedQuizzes?: {id: string; title: string}[]}) {
 const {locale}=usePreferredLocale();const t=copy[locale];const [level,setLevel]=useState(0);const [answer,setAnswer]=useState<number|null>(null);
 return <KnowledgeShell mode="learn"><main className={styles.main}><Link className={styles.back} href={`/?mode=reference&lang=${locale}`}>{t.back}</Link><div className={styles.conceptIntro}><h1>{c.title[locale]}</h1><p>{c.summary[locale]}</p></div><div className={styles.readerGrid}><article className={styles.article}><h2>{t.read}</h2><div role="group" aria-label={t.depth} className={styles.levels}>{t.levels.map((label,i)=><button key={label} aria-pressed={i===level} onClick={()=>setLevel(i)}>{label}</button>)}</div><p className={styles.explanation}>{c.levels[level][locale]}</p><div className={styles.formula}>{c.formula}</div><section className={styles.check}><h2>{t.check}</h2><p>{c.question[locale]}</p><div className={styles.answers}>{c.answers.map((a,i)=><button key={i} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{a[locale]}</button>)}</div>{answer!==null?<div role="status" className={styles.feedback}><strong>{answer===c.correct?t.correct:t.wrong}</strong>{answer===c.correct?<p>{c.levels[2][locale]}</p>:null}<button onClick={()=>setAnswer(null)}>{t.retry}</button></div>:null}<small>{t.note}</small></section></article><div>{c.simulation === 'gravity' ? <GravityLab locale={locale}/> : null}
{c.imageUrl ? <img loading="lazy" decoding="async" src={c.imageUrl} alt={c.title[locale]} className={styles.conceptImage}/> : null}
{c.videoUrl ? <a href={c.videoUrl} target="_blank" rel="noreferrer" className={styles.primary}>{({ja:'動画を見る',en:'Watch video',zh:'观看视频'})[locale]} <Arrow/></a> : null}
{c.audioUrl ? <audio controls src={c.audioUrl} aria-label={c.title[locale]} style={{width:'100%',marginTop:20}}/> : null}<div className={styles.sources}><h2>{t.source}</h2>{c.sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer" style={{display:'flex',marginBottom:12}}>{source.label} <Arrow/></a>)}</div></div></div>{linkedQuizzes.length ? <section className={styles.catalog}><h2>{({ja:'クイズで学びを深める',en:'Continue with quizzes',zh:'通过测验深入学习'})[locale]}</h2>{linkedQuizzes.map(q=><Link className={styles.row} key={q.id} href={`/watch/${q.id}?lang=${locale}`}><span/><h3>{q.title}</h3><Arrow/></Link>)}</section> : null}
{c.prerequisiteSlugs.length ? <section className={styles.sources}><h2>{({ja:'先に知っておきたいこと',en:'Before you begin',zh:'先了解这些知识'})[locale]}</h2>{catalog.filter(other=>c.prerequisiteSlugs.includes(other.slug)).map(other=><Link key={other.slug} href={`/concepts/${other.slug}?lang=${locale}`} style={{marginRight:20}}>{other.title[locale]}</Link>)}</section> : null}
<section className={styles.catalog}><h2>{t.related}</h2>{catalog.filter(other=>c.relatedSlugs.includes(other.slug)).map((other,i)=><Link key={other.slug} className={styles.row} href={`/concepts/${other.slug}?lang=${locale}`}><span className={styles.number}>0{i+1}</span><h3>{other.title[locale]}</h3><p>{other.summary[locale]}</p><Arrow/></Link>)}</section></main></KnowledgeShell>;
}

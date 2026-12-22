'use client';
/* Existing editorial images are served from their managed or external URLs. */
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { quizPreviewTitle, type ConceptSummary, type QuizPreview } from '@/lib/content-discovery';
import type { Locale } from '@/app/types';
import styles from './collection.module.css';

export function ConceptCollection({ concepts, locale, title }: { concepts: ConceptSummary[]; locale: Locale; title: string }) {
  return <section className={styles.section} aria-label={title}><div className={styles.sectionHead}><h2>{title}</h2><span>{concepts.length} {({ja:'件',en:'topics',zh:'个主题'})[locale]}</span></div>
    <div className={styles.topics}>{concepts.map(c => <Link key={c.slug} href={`/concepts/${c.slug}?lang=${locale}`} className={styles.topic}>
      <span className={styles.kind}>{({ja:'解説を読む',en:'Read this topic',zh:'阅读知识'})[locale]}</span><h3>{c.title[locale]} <span aria-hidden="true">→</span></h3><p>{c.summary[locale]}</p>
    </Link>)}</div>
    {!concepts.length && <p role="status" className={styles.empty}>{({ja:'一致する解説はありません。別のキーワードを試してください。',en:'No matching topics. Try another keyword.',zh:'没有匹配的知识主题，请尝试其他关键词。'})[locale]}</p>}
  </section>;
}
export function QuizCollection({ quizzes, concepts = [], locale, title, compact = false }: { compact?: boolean; quizzes: QuizPreview[]; concepts?: ConceptSummary[]; locale: Locale; title: string }) {
  return <section className={compact ? `${styles.section} ${styles.compact}` : styles.section} aria-label={title}>
    <div className={styles.sectionHead}>
      <h2>{title}</h2>
      <Link href={`/?library=1&format=quiz&lang=${locale}`}>
        {({ja:'すべてのクイズ',en:'All quizzes',zh:'全部测验'})[locale]} →
      </Link>
    </div>
    <div className={styles.quizzes}>{quizzes.map(q => {
      const t = quizPreviewTitle(q, locale);
      return <article key={q.id} className={styles.quiz}><Link href={`/watch/${q.id}?lang=${locale}${compact ? '#quiz-question' : ''}`}>
        <div className={styles.media}>{(t?.imageUrl || q.imageUrl) ? <img src={t?.imageUrl || q.imageUrl} alt="" loading="lazy" decoding="async"/> : <span>?</span>}</div>
        <span className={styles.kind}>{({ja:'クイズ',en:'Quiz',zh:'测验'})[locale]} · {({ja:`${q.targetAge}歳向け`,en:`Age ${q.targetAge}`,zh:`${q.targetAge}岁`})[locale]}</span><h3>{t?.title || ({ja:'クイズに挑戦',en:'Try this quiz',zh:'挑战测验'})[locale]} <span aria-hidden="true">→</span></h3></Link>
        {concepts.filter(c=>c.quizIds.includes(q.id)).map(c=><Link className={styles.connection} key={c.slug} href={`/concepts/${c.slug}?lang=${locale}`}>{({ja:'解説',en:'Read',zh:'阅读'})[locale]}：{c.title[locale]} →</Link>)}
      </article>;
    })}</div>
    {!quizzes.length && <p className={styles.empty}>{({ja:'公開されているクイズはまだありません。',en:'No quizzes available yet.',zh:'暂无测验。'})[locale]}</p>}
  </section>;
}

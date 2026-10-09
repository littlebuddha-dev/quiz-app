import type { Locale } from '@/app/types';
import type { EditorialReview } from '@/lib/concept-authoring';
import type { KnowledgeConcept } from '@/lib/knowledge-model';
import styles from './studio.module.css';

export default function ReviewReport({ review, locale, sources = [] }: { review: EditorialReview; locale: Locale; sources?: KnowledgeConcept['sources'] }) {
  const t = (ja: string, en: string, zh: string) => ({ ja, en, zh })[locale];
  const state = { supported: t('根拠メモと対応','Matched to evidence notes','与依据笔记对应'), uncertain: t('根拠の追加・確認が必要','More evidence needed','需要补充或核查依据'), contradicted: t('根拠と矛盾の可能性','Potential contradiction','可能与依据矛盾') };
  return <div className={styles.reviewReport}>
    <h4>{review.verdict === 'revise' ? t('修正・確認が必要です','Revisions or checks needed','需要修改或核查') : t('編集者による確認へ','Ready for editorial review','进入人工核查')}</h4>
    <p>{review.summary[locale]}</p>
    <ul className={styles.qualityList}>{review.issues.map((issue, i) => <li key={i}><strong>{issue.severity === 'error' ? t('要修正','Revise','需修改') : t('確認','Check','核查')} · {issue.field}</strong><br/>{issue.message[locale]}</li>)}</ul>
    {review.claims?.length ? <details open className={styles.claims}><summary>{t('重要な主張と根拠の対応','Key claims and their evidence','关键论点与依据')}</summary>{review.claims.map((claim, i) => <div key={i} data-status={claim.status} className={styles.claim}><strong>{state[claim.status]}</strong><p>{claim.claim[locale]}</p>{claim.sourceIndex !== null && sources[claim.sourceIndex] ? <a href={sources[claim.sourceIndex].url} target="_blank" rel="noreferrer">{sources[claim.sourceIndex].label}</a> : null}{claim.quote ? <blockquote>{claim.quote}</blockquote> : null}</div>)}</details> : null}
    <p>{t('AIは入力された根拠メモと照合しています。出典本文・正解・画像の正確さは編集者が最終確認してください。','AI compares against supplied evidence notes. An editor checks original sources, answers and image accuracy.','AI仅与输入的依据笔记核对，编辑者需最终核查原始来源、答案与图片。')}</p>
  </div>;
}

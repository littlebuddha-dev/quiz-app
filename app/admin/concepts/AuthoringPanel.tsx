'use client';
import { useState } from 'react';
import type { Locale } from '@/app/types';
import { AI_MODELS } from '@/lib/ai-models';
import { conceptQuality, type QualityNote } from '@/lib/concept-quality';
import type { EditorialReview } from '@/lib/concept-authoring';
import type { KnowledgeConcept } from '@/lib/knowledge-model';
import styles from './studio.module.css';
import ReviewReport from './ReviewReport';

type Proposal = { concept: KnowledgeConcept; review: EditorialReview; quality: QualityNote[]; modelId: string; original: string; mode: 'draft' | 'review' | 'revise' };
export default function AuthoringPanel({ draft, locale, busy, onBusy, onApply }: { draft: KnowledgeConcept; locale: Locale; busy: boolean; onBusy: (v: boolean) => void; onApply: (c: KnowledgeConcept) => void }) {
  const t = (ja: string, en: string, zh: string) => ({ ja, en, zh })[locale];
  const [modelId, setModelId] = useState('');
  const [reviewerId, setReviewerId] = useState('');
  const [brief, setBrief] = useState('');
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [error, setError] = useState('');
  const [stage, setStage] = useState('');
  const snapshot = JSON.stringify({ draft, brief, modelId, reviewerId });
  const stale = !!proposal && proposal.original !== snapshot;
  const notes = conceptQuality(draft);
  const evidence = draft.sources.some(s => (s.evidence?.trim().length ?? 0) >= 40);
  async function run(mode: 'draft' | 'review' | 'revise') {
    onBusy(true); setError(''); setStage(mode);
    try {
      const response = await fetch('/api/admin/concepts/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ draft: mode === 'revise' && proposal ? proposal.concept : draft, mode, modelId: modelId || undefined, reviewerId: reviewerId || undefined, brief, feedback: mode === 'revise' ? proposal?.review : undefined }) });
      const result = await response.json() as Omit<Proposal, 'original' | 'mode'> & { error?: string };
      if (!response.ok) {
        const messages: Record<string, string> = {
          EVIDENCE_REQUIRED: t('出典の根拠メモを40文字以上入力してください。','Add at least 40 characters of source evidence.','请填写至少40个字符的来源依据。'),
          BUDGET_EXCEEDED: t('AI予算の上限に達しました。','AI budget limit reached.','已达到AI预算上限。'),
          CONFIG_ERROR: t('選択したモデルのAPIキーが設定されていません。','The selected provider has no configured API key.','所选模型尚未配置API密钥。'),
          INVALID_AI_OUTPUT: t('AIの出力を検証できませんでした。入力は保持されています。','AI output did not pass validation. Your input is preserved.','AI输出未通过验证，当前输入已保留。'),
        };
        throw new Error(messages[result.error ?? ''] || t('生成できませんでした。必須項目と接続を確認してください。','Could not complete generation. Check required fields and connectivity.','无法完成生成，请检查必填字段与连接。'));
      }
      setProposal({ ...result, original: snapshot, mode });
    } catch (e) { setError(e instanceof Error ? e.message : t('処理に失敗しました。','Operation failed.','操作失败。')); }
    finally { onBusy(false); setStage(''); }
  }
  return <section className={styles.ai} aria-label={t('AI制作デスク','AI editorial desk','AI创作台')}>
    <h3>{t('好奇心から、理解までを設計する。','Design a path to understanding.','从好奇走向理解。')}</h3>
    <p>{t('出典の根拠メモ → 3言語の教材下書き → 別のAI呼び出しでレビュー。提案を見てから採用できます。URL本文は自動取得しません。','Source evidence → teaching draft in three languages → a separate AI review. Inspect the proposal before applying it. Source URLs are not fetched.','来源依据 → 三语教材草稿 → 单独调用AI审核。查看建议后再采用，不自动读取来源网页。')}</p>
    {notes.length ? <ul className={styles.qualityList}>{notes.map(n => <li key={n.code}>{n.message[locale]}</li>)}</ul> : null}
    <label>{t('制作モデル','Authoring model','创作模型')}<select value={modelId} onChange={e => setModelId(e.target.value)}><option value="">{t('設定済みプロバイダーを自動選択','Automatically use a configured provider','自动选择已配置的提供商')}</option>{AI_MODELS.map(m => <option value={m.id} key={m.id}>{m.name}</option>)}</select></label>
    <label>{t('レビュー用モデル','Review model','审核模型')}<select value={reviewerId} onChange={e => setReviewerId(e.target.value)}><option value="">{t('制作と同じモデル','Same as authoring model','与创作模型相同')}</option>{AI_MODELS.map(m => <option value={m.id} key={m.id}>{m.name}</option>)}</select></label>
    <label>{t('教材の狙い・編集指示','Teaching goals and editorial brief','教学目标与编辑要求')}<textarea maxLength={2000} value={brief} onChange={e => setBrief(e.target.value)} placeholder={t('身近な具体例を増やす、誤解しやすい条件を説明する、など','Add everyday examples, clarify assumptions…','增加生活实例、解释容易误解的条件等')}/></label>
    <div className={styles.actions}><button disabled={busy || !evidence || !draft.title.ja.trim() || !draft.summary.ja.trim()} onClick={() => run('draft')}>{t('下書きとレビューを作る','Draft and review','起草并审核')}</button><button disabled={busy || !draft.sources.length} onClick={() => run('review')}>{t('現在の教材をレビュー','Review current content','审核当前教材')}</button></div>
    {stage ? <p role="status">{stage !== 'review' ? t('教材を作成し、続けて整合性をレビューしています…','Drafting, then reviewing consistency…','正在起草并检查一致性…') : t('教材をレビューしています…','Reviewing the content…','正在审核教材…')}</p> : null}
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
    {proposal ? <div className={styles.proposal}>
      <ReviewReport review={proposal.review} locale={locale} sources={proposal.concept.sources}/>
      <button disabled={stale || busy || !evidence} onClick={() => run('revise')}>{t('指摘を反映して再修正・レビュー','Revise from feedback and review again','按反馈修改并重新审核')}</button>
      {proposal.mode !== 'review' ? <>
        <details open><summary>{t('提案された教材を確認','Inspect the proposed content','查看教材建议')}</summary><h4>{proposal.concept.title[locale]}</h4><p>{proposal.concept.hook[locale]}</p><p>{proposal.concept.summary[locale]}</p><p>{proposal.concept.learning?.objective[locale]}</p>{proposal.concept.levels.map((l, i) => <p key={i}><strong>{({ja:['直感','標準','発展','専門'],en:['Simple','Standard','Advanced','Expert'],zh:['直观','标准','进阶','专业']})[locale][i]}</strong><br/>{l[locale]}</p>)}<p>{proposal.concept.formula}</p><p>{proposal.concept.learning?.example[locale]}</p><p>{proposal.concept.learning?.misconception[locale]}</p><p>{proposal.concept.question[locale]}</p>{proposal.concept.answers.map((a, i) => <p key={i}>{i === proposal.concept.correct ? '✓ ' : ''}{a[locale]}<br/>{proposal.concept.learning?.answerExplanations[i][locale]}</p>)}<p>{proposal.concept.learning?.transfer[locale]}</p></details>
        <p>{t('表示言語を切り替えて、3言語の提案を確認できます。','Switch the interface language to inspect all three translations.','切换界面语言可查看三种语言的建议。')}</p>
        <button disabled={stale || busy} onClick={() => { onApply(proposal.concept); setProposal(null); }}>{t('この提案を編集欄に採用','Apply proposal to editor','将建议应用到编辑器')}</button>
      </> : null}
      {stale ? <p role="status">{t('本文や制作条件が変更されています。最新の内容でもう一度レビューしてください。','Content or production settings changed. Review the latest version again.','内容或创作要求已修改，请重新审核最新版本。')}</p> : null}
      <button onClick={() => setProposal(null)}>{t('提案を閉じる','Dismiss','关闭建议')}</button>
    </div> : null}
  </section>;
}

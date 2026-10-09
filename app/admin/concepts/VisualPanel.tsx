'use client';
/* Generated and uploaded assets retain the existing managed-media URL contract. */
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import type { Locale } from '@/app/types';
import type { KnowledgeConcept } from '@/lib/knowledge-model';
import { validateConcept } from '@/lib/knowledge-model';
import { AI_MODELS } from '@/lib/ai-models';
import { CONCEPT_IMAGE_BUDGET_ESTIMATE_USD, VISUAL_STYLES, type VisualPlan, type VisualStyle } from '@/lib/concept-visual';
import type { EditorialReview } from '@/lib/concept-authoring';
import ReviewReport from './ReviewReport';
import styles from './studio.module.css';

type Candidate = { imageUrl: string; plan: VisualPlan; review: EditorialReview | null; reviewError: string | null; imageModelId: string; original: string };
export default function VisualPanel({ draft, locale, busy, onBusy, onApply }: { draft: KnowledgeConcept; locale: Locale; busy: boolean; onBusy: (v: boolean) => void; onApply: (v: Partial<KnowledgeConcept>) => void }) {
  const t = (ja: string, en: string, zh: string) => ({ ja, en, zh })[locale];
  const [style, setStyle] = useState<VisualStyle>('gouache');
  const [modelId, setModelId] = useState('');
  const [brief, setBrief] = useState('');
  const [plan, setPlan] = useState<VisualPlan | null>(null);
  const [planOriginal, setPlanOriginal] = useState('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [checked, setChecked] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [stage, setStage] = useState('');
  const [notice, setNotice] = useState('');
  const snapshot = JSON.stringify({ draft, style, modelId, brief });
  const planStale = !!plan && snapshot !== planOriginal;
  const imageSnapshot = JSON.stringify({ snapshot, plan });
  const ready = !validateConcept(draft, true).length && draft.sources.some(s => (s.evidence?.trim().length ?? 0) >= 40);
  const labels = { gouache: t('水彩・色鉛筆','Gouache & pencil','水彩与彩铅'), paper: t('切り絵・コラージュ','Paper collage','剪纸拼贴'), editorial: t('雑誌のような写真','Editorial photography','杂志摄影') };
  async function run(mode: 'plan' | 'image') {
    onBusy(true); setError(''); setStage(mode); setNotice('');
    try {
      const response = await fetch('/api/admin/concepts/visual', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ draft, style, modelId: modelId || undefined, brief, mode, plan }) });
      const data = await response.json() as Omit<Candidate, 'original'> & { error?: string };
      if (!response.ok) {
        const errors: Record<string, string> = {
          EVIDENCE_REQUIRED: t('出典に40文字以上の根拠メモを追加してください。','Add a source evidence note of at least 40 characters.','请添加至少40个字符的来源依据。'),
          VALIDATION: t('先に3言語の本文・問題・出典を完成させてください。','Complete the content, check and sources in all three languages first.','请先完成三语正文、题目与来源。'),
          CONFIG_ERROR: t('選択したAIのAPIキーが未設定です。','The selected AI provider is not configured.','尚未配置所选AI的API密钥。'),
          BUDGET_EXCEEDED: t('AI予算の残額が不足しています。','Insufficient AI budget remaining.','AI预算余额不足。'),
        };
        throw new Error(errors[data.error ?? ''] || t('生成できませんでした。入力と候補は保持されています。','Generation failed. Your input and candidates are preserved.','生成失败，输入与候选图片已保留。'));
      }
      if (mode === 'plan') { setPlan(data.plan); setPlanOriginal(snapshot); setCandidates([]); setChecked([]); }
      else { setCandidates(old => [{ ...data, original: imageSnapshot }, ...old].slice(0, 2)); setChecked([]); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Error'); }
    finally { onBusy(false); setStage(''); }
  }
  return <section className={`${styles.ai} ${styles.visualDesk}`} aria-label={t('ビジュアル制作デスク','Visual editorial desk','视觉创作台')}>
    <h3>{t('知りたくなる、一枚をつくる。','Create an image that invites curiosity.','创作一张引发好奇的图片。')}</h3>
    {draft.imageUrl ? <details className={styles.currentArt}><summary>{t('現在の画像を確認','View current image','查看当前图片')}</summary><img src={draft.imageUrl} alt={draft.imageAlt?.[locale] || draft.title[locale]}/>{draft.imageCaption?.[locale] ? <p>{draft.imageCaption[locale]}</p> : null}</details> : null}
    <p>{t('教材と根拠から構図を企画 → 画像生成 → 画像そのものをレビュー。数値や面積の正確さが必要な図は「実験・図解」を使います。','Plan from content and evidence → generate → review the actual image. Use Experiments & diagrams for exact quantities or areas.','根据教材与依据设计构图 → 生成图片 → 审核图片本身。精确数量或面积请使用“实验与图解”。')}</p>
    <div className={styles.styleChoices} role="group" aria-label={t('画風','Art direction','画风')}>{VISUAL_STYLES.map(s => <button type="button" key={s} data-style={s} aria-pressed={style === s} disabled={busy} onClick={() => setStyle(s)}>{labels[s]}</button>)}</div>
    <label>{t('画像制作モデル','Visual production model','图片制作模型')}<select value={modelId} onChange={e => setModelId(e.target.value)}><option value="">{t('設定済みプロバイダーを自動選択','Use a configured provider','自动选择已配置的提供商')}</option>{AI_MODELS.map(m => <option key={m.id} value={m.id}>{m.name} · {m.imageModelId}</option>)}</select></label>
    <label>{t('見せたい場面・こだわり','Scene and preferences','画面与风格要求')}<textarea maxLength={2000} value={brief} onChange={e => setBrief(e.target.value)} placeholder={t('植物の葉と根を大きく。温かい光と鮮やかな緑で。','Large leaves and roots, warm light and vivid green.','突出植物的叶与根，温暖光线与鲜亮绿色。')}/></label>
    <p>{t(`画像は1枚あたり$${CONCEPT_IMAGE_BUDGET_ESTIMATE_USD.toFixed(2)}の概算で予算計上。企画・レビューの文章利用量は別途記録されます。`, `Images count as an estimated $${CONCEPT_IMAGE_BUDGET_ESTIMATE_USD.toFixed(2)} each toward the budget. Planning and review usage is recorded separately.`, `每张图片按估算$${CONCEPT_IMAGE_BUDGET_ESTIMATE_USD.toFixed(2)}计入预算，策划与审核用量另行记录。`)}</p>
    {!ready ? <p>{t('先に本文・問題の3言語と、出典の根拠メモを完成させてください。','First complete all three languages and source evidence notes.','请先完成三语内容与来源依据。')}</p> : null}
    <button disabled={busy || !ready} onClick={() => run('plan')}>{t('ビジュアル案を企画','Plan the visual','策划视觉方案')}</button>
    {stage ? <p role="status">{stage === 'plan' ? t('構図と正確さの条件を企画しています…','Planning composition and accuracy constraints…','正在设计构图与准确性要求…') : t('画像を生成し、内容との一致を点検しています…','Generating and inspecting the image…','正在生成并审核图片…')}</p> : null}
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}{notice ? <p role="status" className={styles.notice}>{notice}</p> : null}
    {plan ? <div className={styles.proposal}>
      <h4>{t('構図と正確さの設計','Composition and accuracy','构图与准确性')}</h4><p>{plan.scene[locale]}</p><p className={styles.visualAccuracy}>{plan.accuracy[locale]}</p>
      <details><summary>{t('プロンプト・説明文を調整','Adjust the prompt and descriptions','调整提示词与说明')}</summary><label>{t('画像生成プロンプト','Image prompt','图片提示词')}<textarea maxLength={4000} value={plan.prompt} onChange={e => setPlan({ ...plan, prompt: e.target.value })}/></label>{(['alt','caption'] as const).map(key => <label key={key}>{key === 'alt' ? t('代替テキスト','Alt text','替代文本') : t('キャプション','Caption','图片说明')} · {locale}<textarea maxLength={1000} value={plan[key][locale]} onChange={e => setPlan({ ...plan, [key]: { ...plan[key], [locale]: e.target.value } })}/></label>)}</details>
      {planStale ? <p role="status">{t('教材・画風・指示が変更されています。最新の内容で企画し直してください。','Content or direction changed. Plan again from the latest version.','内容或要求已修改，请根据最新版本重新策划。')}</p> : null}
      <button disabled={busy || planStale} onClick={() => run('image')}>{candidates.length ? t('別の候補を生成して比較','Generate another candidate','生成另一张候选图') : t('この案で画像を生成・レビュー','Generate and review this image','按此方案生成并审核')}</button>
      <div className={styles.candidates}>{candidates.map((candidate, i) => {
        const stale = candidate.original !== imageSnapshot;
        return <article className={styles.candidate} key={`${candidate.imageUrl}-${i}`}><h4>{i === 0 ? t('最新の候補','Latest candidate','最新候选图') : t('前の候補','Previous candidate','上一张候选图')}</h4><img src={candidate.imageUrl} alt={candidate.plan.alt[locale]}/><p>{candidate.plan.caption[locale]}</p><small>{candidate.imageModelId}</small>
          {candidate.review ? <ReviewReport review={candidate.review} locale={locale}/> : <p role="status">{t('画像レビューが完了していません。採用する場合は画像と出典を手動で確認してください。','Image review did not complete. Inspect the image and sources manually before applying.','图片审核未完成，采用前请手动核查图片与来源。')}</p>}
          <label className={styles.check}><input type="checkbox" checked={checked.includes(candidate.imageUrl)} onChange={e => setChecked(v => e.target.checked ? [...v, candidate.imageUrl] : v.filter(url => url !== candidate.imageUrl))}/>{t('画像・3言語の説明文・指摘内容を確認した','I checked the image, all three descriptions and review findings','已核查图片、三语说明与审核意见')}</label>
          <button disabled={busy || stale || !checked.includes(candidate.imageUrl)} onClick={() => { onApply({ imageUrl: candidate.imageUrl, imageAlt: candidate.plan.alt, imageCaption: candidate.plan.caption }); setPlan(null); setCandidates([]); setNotice(t('編集欄に採用しました。下書きを保存してプレビューできます。','Applied to the editor. Save the draft to preview.','已应用到编辑器，保存草稿后可预览。')); }}>{t('この画像を編集欄に採用','Apply this image to the editor','采用此图片')}</button>
          {stale ? <p>{t('入力が変わったため、この候補は採用できません。','Input changed; this candidate is stale.','输入已改变，此候选图已过期。')}</p> : null}
        </article>;
      })}</div>
    </div> : null}
  </section>;
}

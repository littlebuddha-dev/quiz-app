'use client';
import type { Locale } from '@/app/types';
import { blankLearning, type LearningDesign } from '@/lib/knowledge-model';
export default function LearningEditor({ value, locale, uiLocale, onChange }: { value?: LearningDesign; locale: Locale; uiLocale: Locale; onChange: (value: LearningDesign | undefined) => void }) {
  const t = (ja: string, en: string, zh: string) => ({ ja, en, zh })[uiLocale];
  if (!value) return <button onClick={() => onChange(blankLearning())}>{t('学習目標・具体例・誤解の解説を追加','Add a learning design','添加教学设计')}</button>;
  const labels = { objective: t('学習目標：何を説明できるようになる？','Learning goal: what can readers explain?','学习目标：读者将能解释什么？'), example: t('具体例・考え方の手順','Worked example','实例与推理步骤'), misconception: t('よくある誤解と、その理由','Common misconception and why it fails','常见误解及原因'), transfer: t('別の場面で考える問い','Question for a new context','迁移到新情境的问题') };
  return <><h3>{t('理解につながる学習設計','Learning design','教学设计')}</h3>{(Object.keys(labels) as Array<keyof typeof labels>).map(key => <label key={key}>{labels[key]}<textarea value={value[key][locale]} onChange={e => onChange({ ...value, [key]: { ...value[key], [locale]: e.target.value } })}/></label>)}{value.answerExplanations.map((item, i) => <label key={i}>{t('選択肢の理由・誤答へのヒント','Reasoning / hint for option','选项解释与提示')} {i + 1}<textarea value={item[locale]} onChange={e => onChange({ ...value, answerExplanations: value.answerExplanations.map((v, j) => i === j ? { ...v, [locale]: e.target.value } : v) })}/></label>)}<button onClick={() => onChange(undefined)}>{t('追加の学習設計を外す','Remove learning design','移除教学设计')}</button></>;
}

import { LOCALES, type KnowledgeConcept } from './knowledge-model';
import type { Localized } from './concepts';

export type QualityNote = { code: string; message: Localized };
export function conceptQuality(concept: KnowledgeConcept): QualityNote[] {
  const notes: QualityNote[] = [];
  const add = (code: string, ja: string, en: string, zh: string) => notes.push({ code, message: { ja, en, zh } });
  if (!concept.sources.some(s => (s.evidence?.trim().length ?? 0) >= 40)) add('evidence', '出典の根拠メモを追加すると、AIが事実を照合できます。', 'Add source evidence notes so AI can compare factual claims.', '添加来源依据，便于AI核对事实。');
  if (!concept.learning) add('learning', '学習目標・具体例・誤解・選択肢の解説を追加しましょう。', 'Add a learning goal, example, misconception and answer explanations.', '请添加学习目标、实例、常见误解与选项解释。');
  for (const locale of LOCALES) {
    if (!concept.hook[locale].trim()) add(`hook.${locale}`, `${locale}: 読者の好奇心を引き出す問いを追加しましょう。`, `${locale}: Add a question that invites curiosity.`, `${locale}：添加引发好奇的问题。`);
    if (new Set(concept.levels.map(l => l[locale].trim())).size < 4) add(`depth.${locale}`, `${locale}: 4段階を同じ説明の繰り返しにしないでください。`, `${locale}: Each depth should add understanding, not repeat the same text.`, `${locale}：四层解释应逐步深入，避免重复。`);
  }
  return notes;
}

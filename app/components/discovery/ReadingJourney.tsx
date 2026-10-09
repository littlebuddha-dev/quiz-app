'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Locale } from '@/app/types';
import type { KnowledgeConcept } from '@/lib/knowledge-model';
import { nextConcept, parseReadingProgress, readingJourney } from '@/lib/discovery';
import DiscoveryLink, { trackDiscovery } from './DiscoveryLink';
import styles from './discovery.module.css';

const KEY = 'cue-reading-v1';
const EVENT = 'cue-reading-change';
function subscribe(listener: () => void) {
  window.addEventListener('storage', listener); window.addEventListener(EVENT, listener);
  return () => { window.removeEventListener('storage', listener); window.removeEventListener(EVENT, listener); };
}
function snapshot() { try { return window.localStorage.getItem(KEY) ?? ''; } catch { return ''; } }
function save(completedSlug?: string, last?: string) {
  const previous = parseReadingProgress(snapshot());
  const progress = completedSlug ? { ...previous, completed: [...new Set([...previous.completed, completedSlug])].slice(-500) } : { ...previous, last: last ?? previous.last };
  try { window.localStorage.setItem(KEY, JSON.stringify(progress)); window.dispatchEvent(new Event(EVENT)); return true; } catch { return false; }
}
const copy = {
  ja: { label: 'あなたの学びの続き', title: 'ひとつずつ、世界を広げよう。', next: '続きを読む', first: '最初の解説へ', done: 'すべて読了しました。気になるテーマをもう一度。', mark: '読み終えた', marked: '読了済み', after: '次に読むテーマ', note: '読了記録はこのブラウザーに保存されます。', clear: '読了記録をリセット', failed: 'このブラウザーでは記録を保存できません。', reset: '読了記録をリセットしました。' },
  en: { label: 'Your reading journey', title: 'One idea opens another.', next: 'Continue reading', first: 'Read the first topic', done: 'You have read every topic. Revisit a favorite.', mark: 'Mark as read', marked: 'Read', after: 'Next topic to explore', note: 'Reading progress is saved in this browser.', clear: 'Reset reading progress', failed: 'Progress could not be saved in this browser.', reset: 'Reading progress reset.' },
  zh: { label: '继续你的学习', title: '从一个知识，走向另一个。', next: '继续阅读', first: '阅读第一个主题', done: '已读完全部主题，可以重温感兴趣的内容。', mark: '标记为已读', marked: '已读', after: '接下来探索', note: '阅读进度保存在此浏览器中。', clear: '重置阅读进度', failed: '此浏览器无法保存阅读进度。', reset: '阅读进度已重置。' },
};
export default function ReadingJourney({ catalog, locale, currentSlug }: { catalog: KnowledgeConcept[]; locale: Locale; currentSlug?: string }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '');
  const [message, setMessage] = useState('');
  const progress = parseReadingProgress(raw);
  const journey = readingJourney(catalog, progress);
  const next = currentSlug ? nextConcept(catalog, progress.completed, currentSlug) : journey.next;
  const t = copy[locale];
  const current = catalog.find(c => c.slug === currentSlug);
  const hasHistory = Boolean(progress.last || journey.completed);
  const startingLabel = ({ja:'迷ったら、この解説から',en:'A good place to start',zh:'从这个主题开始'})[locale];
  useEffect(() => { if (currentSlug) save(undefined, currentSlug); }, [currentSlug]);
  if (!catalog.length) return null;
  return <section className={styles.journey} aria-label={t.label}>
    {current ? <div className={styles.completion}><span>{current.title[locale]}</span><button type="button" disabled={progress.completed.includes(currentSlug!)} onClick={() => { if (save(currentSlug)) trackDiscovery('reading_complete', 'concept_end', currentSlug!); else setMessage(t.failed); }}>{progress.completed.includes(currentSlug!) ? t.marked : ({ja:'この解説を読了にする',en:'Mark this topic as read',zh:'将此主题标记为已读'})[locale]}</button></div> : null}
    <div className={styles.eyebrow}>{currentSlug ? t.after : hasHistory ? t.label : startingLabel}</div>
    <h2>{next?.title[locale] ?? t.done}</h2>
    <p>{next?.summary[locale] ?? t.done}</p>
    <small>{({ ja: `全${catalog.length}件の解説のうち、${journey.completed}件を読了`, en: `${journey.completed} of ${catalog.length} topics read`, zh: `已读 ${journey.completed} / ${catalog.length} 个主题` })[locale]}</small>
    <progress value={journey.completed} max={catalog.length} aria-label={t.label} />
    <div className={styles.actions}>
      {next ? <DiscoveryLink className={styles.primary} placement={currentSlug ? 'concept_next' : 'home_continue'} contentId={next.slug} href={`/concepts/${next.slug}?lang=${locale}`}>{currentSlug ? ({ja:'次の解説を読む',en:'Read the next topic',zh:'阅读下一个主题'})[locale] : !hasHistory ? t.first : t.next} →</DiscoveryLink> : <DiscoveryLink placement="journey_library" contentId="library" href={`/?library=1&lang=${locale}`}>{({ja:'ライブラリへ',en:'Explore the library',zh:'浏览内容库'})[locale]} →</DiscoveryLink>}
    </div>
    <small>{t.note}</small>
    {!currentSlug && (progress.completed.length > 0 || progress.last) ? <button className={styles.reset} type="button" onClick={() => { try { window.localStorage.removeItem(KEY); window.dispatchEvent(new Event(EVENT)); setMessage(t.reset); } catch { setMessage(t.failed); } }}>{t.clear}</button> : null}
    <span role="status">{message}</span>
  </section>;
}

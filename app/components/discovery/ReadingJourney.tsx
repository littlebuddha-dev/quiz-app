'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Locale } from '@/app/types';
import type { KnowledgeConcept } from '@/lib/knowledge-model';
import { learningOrder } from '@/lib/knowledge-model';
import { parseReadingProgress, readingJourney } from '@/lib/discovery';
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
  ja: { label: 'あなたの学びの続き', title: 'ひとつずつ、世界を広げよう。', next: '続きを読む', first: '最初の解説へ', done: 'すべて読了しました。気になるテーマをもう一度。', mark: '読み終えた', marked: '読了済み', after: '次につながる解説', note: '読了記録はこのブラウザーに保存されます。', clear: '読了記録をリセット', failed: 'このブラウザーでは記録を保存できません。', reset: '読了記録をリセットしました。' },
  en: { label: 'Your reading journey', title: 'One idea opens another.', next: 'Continue reading', first: 'Read the first topic', done: 'You have read every topic. Revisit a favorite.', mark: 'Mark as read', marked: 'Read', after: 'Where this idea leads', note: 'Reading progress is saved in this browser.', clear: 'Reset reading progress', failed: 'Progress could not be saved in this browser.', reset: 'Reading progress reset.' },
  zh: { label: '继续你的学习', title: '从一个知识，走向另一个。', next: '继续阅读', first: '阅读第一个主题', done: '已读完全部主题，可以重温感兴趣的内容。', mark: '标记为已读', marked: '已读', after: '接下来了解', note: '阅读进度保存在此浏览器中。', clear: '重置阅读进度', failed: '此浏览器无法保存阅读进度。', reset: '阅读进度已重置。' },
};
export default function ReadingJourney({ catalog, locale, currentSlug }: { catalog: KnowledgeConcept[]; locale: Locale; currentSlug?: string }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '');
  const [message, setMessage] = useState('');
  const progress = parseReadingProgress(raw);
  const journey = readingJourney(catalog, progress);
  const ordered = learningOrder(catalog);
  const currentIndex = ordered.findIndex(c => c.slug === currentSlug);
  const next = currentSlug ? ordered[currentIndex + 1] ?? ordered.find(c => c.slug !== currentSlug && !progress.completed.includes(c.slug)) : journey.next;
  const t = copy[locale];
  useEffect(() => { if (currentSlug) save(undefined, currentSlug); }, [currentSlug]);
  if (!catalog.length) return null;
  return <section className={styles.journey} aria-label={t.label}>
    <div className={styles.eyebrow}>{currentSlug ? t.after : t.label}</div>
    <h2>{currentSlug ? next?.title[locale] ?? (journey.completed === catalog.length ? t.done : ({ja:'学びを、あなたの知識に。',en:'Make this knowledge your own.',zh:'让所学成为自己的知识。'})[locale]) : t.title}</h2>
    <p>{currentSlug && next ? next.summary[locale] : !journey.next ? t.done : ({ ja: `全${catalog.length}件の解説のうち、${journey.completed}件を読了`, en: `${journey.completed} of ${catalog.length} topics read`, zh: `已读 ${journey.completed} / ${catalog.length} 个主题` })[locale]}</p>
    <progress value={journey.completed} max={catalog.length} aria-label={t.label} />
    <div className={styles.actions}>
      {currentSlug ? <button type="button" disabled={progress.completed.includes(currentSlug)} onClick={() => { if (save(currentSlug)) trackDiscovery('reading_complete', 'concept_end', currentSlug); else setMessage(t.failed); }}>{progress.completed.includes(currentSlug) ? t.marked : t.mark}</button> : null}
      {next ? <DiscoveryLink className={styles.primary} placement={currentSlug ? 'concept_next' : 'home_continue'} contentId={next.slug} href={`/concepts/${next.slug}?lang=${locale}`}>{!currentSlug && !progress.last ? t.first : t.next} →</DiscoveryLink> : <DiscoveryLink placement="journey_library" contentId="library" href={`/?library=1&lang=${locale}`}>{({ja:'ライブラリへ',en:'Explore the library',zh:'浏览内容库'})[locale]} →</DiscoveryLink>}
    </div>
    <small>{t.note}</small>
    {!currentSlug && (progress.completed.length > 0 || progress.last) ? <button className={styles.reset} type="button" onClick={() => { try { window.localStorage.removeItem(KEY); window.dispatchEvent(new Event(EVENT)); setMessage(t.reset); } catch { setMessage(t.failed); } }}>{t.clear}</button> : null}
    <span role="status">{message}</span>
  </section>;
}

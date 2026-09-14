'use client';
import type { Locale } from '@/app/types';
import type { QuizPreview } from '@/lib/content-discovery';
import { quizPreviewTitle } from '@/lib/content-discovery';
import DiscoveryLink from './DiscoveryLink';
import styles from './discovery.module.css';

export default function DailyDiscovery({ quiz, locale }: { quiz: QuizPreview; locale: Locale }) {
  const title = quizPreviewTitle(quiz, locale)?.title;
  if (!title) return null;
  return <section className={styles.daily} aria-label={({ja:'今日の一問',en:'Today’s quiz',zh:'每日一题'})[locale]}>
    <span className={styles.eyebrow}>{({ja:'今日の一問',en:'Today’s quiz',zh:'每日一题'})[locale]} / DAILY DISCOVERY</span>
    <h2>{title.split(/(?<=[、，。！？])/).map((part, index) => <span className={styles.phrase} key={index}>{part}</span>)}</h2>
    <p>{({ja:'過去のクイズにも、新しい発見が。毎日違う一問をお届けします。',en:'Rediscover the archive with a different quiz each day.',zh:'从往期测验中发现新知识，每天探索一道不同的题。'})[locale]}</p>
    <div className={styles.actions}><DiscoveryLink className={styles.primary} placement="daily_quiz" contentId={quiz.id} href={`/watch/${quiz.id}?lang=${locale}`}>{({ja:'今日の一問に挑戦',en:'Try today’s quiz',zh:'挑战每日一题'})[locale]} →</DiscoveryLink><span>{({ja:`${quiz.targetAge}歳向け`,en:`Age ${quiz.targetAge}`,zh:`${quiz.targetAge}岁`})[locale]}</span></div>
    <small>{({ja:'日本時間を基準に日替わりで紹介',en:'A daily selection based on Japan time',zh:'按日本时间每日更新'})[locale]}</small>
  </section>;
}

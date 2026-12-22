'use client';

import Link from 'next/link';
import type { Locale } from '@/app/types';
import { quizPreviewTitle, type QuizPreview } from '@/lib/content-discovery';
import DiscoveryLink from './DiscoveryLink';
import styles from './daily.module.css';

export default function DailyDiscovery({ quiz, locale }: { quiz: QuizPreview; locale: Locale }) {
  const translation = quizPreviewTitle(quiz, locale);
  const image = translation?.imageUrl || quiz.imageUrl;
  const label = { ja: '今日の一問', en: 'Today’s quiz', zh: '每日一题' }[locale];
  return (
    <section className={styles.daily} aria-label={label}>
      <div className={styles.copy}>
        <div className={styles.meta}>
          <strong>{label}</strong>
          <span>{({ja:`${quiz.targetAge}歳向け`, en:`Age ${quiz.targetAge}`, zh:`${quiz.targetAge}岁`})[locale]}</span>
        </div>
        <h1 id="daily-title">{translation?.title}</h1>
        <div className={styles.actions}>
          <DiscoveryLink
            className={styles.start}
            placement="daily_quiz"
            contentId={quiz.id}
            href={`/watch/${quiz.id}?lang=${locale}#quiz-question`}
            aria-describedby="daily-title"
          >
            {({ja:'クイズに挑戦', en:'Start quiz', zh:'开始答题'})[locale]}
            <span aria-hidden="true">→</span>
          </DiscoveryLink>
          <Link className={styles.browse} href={`/?library=1&format=quiz&lang=${locale}`}>
            {({ja:'クイズ一覧', en:'Browse quizzes', zh:'测验列表'})[locale]}
          </Link>
        </div>
      </div>
      {image && (
        // Editorial images can also be hosted outside the site.
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.art} src={image} alt="" fetchPriority="high" />
      )}
    </section>
  );
}

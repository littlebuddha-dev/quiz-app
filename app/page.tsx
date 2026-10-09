/* eslint-disable @typescript-eslint/no-explicit-any */
// Path: app/page.tsx
// Title: YouTube-like Main Dashboard (Server Component)
// Purpose: Fetches quiz data from the database and passes it to the client component.

import { createPrisma } from '@/lib/prisma';
import { getCloudflareContext } from '@/lib/cloudflare';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { ensureLocalUser } from '@/lib/clerk-sync';
import { summarizeConcepts } from '@/lib/content-discovery';
import { publicConcepts } from '@/lib/knowledge-store';
import { prisma as knowledgeDb } from '@/lib/prisma';
import { dailyQuiz } from '@/lib/daily-quiz';
import KnowledgeHome from './components/knowledge/KnowledgeHome';
import QuizClientWrapper from './components/QuizClientWrapper';
import { Quiz, StudyRecommendations, WeakCategoryInsight } from './types';
import { calculateStreak } from '@/lib/streak';
import { getAbsoluteUrl, getDefaultOgImageUrl, getRootMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';
import { getServerLocale } from '@/lib/locale-server';
import { getSiteUrl } from '@/lib/site-config';
import { homePageUrl, languageAlternates } from '@/lib/sitemap-pages';



export const revalidate = 300; // 5分間のキャッシュを許可

type HomeCategorySummary = {
  id: string;
  name: string;
  nameJa: string | null;
  nameEn: string | null;
  nameZh: string | null;
  minAge: number;
  maxAge: number | null;
  icon: string | null;
};

function getTodayLabel() {
  const now = new Date();
  return now.toISOString().slice(0, 10);
}

function getDefaultAgeRangeForUser(age: number | null) {
  if (age === null) {
    return { min: 0, max: 100 };
  }

  if (age <= 6) return { min: 0, max: 6 };
  if (age <= 9) return { min: 6, max: 9 };
  if (age <= 12) return { min: 10, max: 12 };
  if (age <= 15) return { min: 13, max: 15 };
  if (age <= 18) return { min: 16, max: 18 };
  if (age <= 22) return { min: 18, max: 22 };
  return { min: 18, max: 100 };
}

function normalizeCategoryToken(value: string) {
  return value.trim().toLowerCase();
}

function resolveCategoryParamToId(rawValue: string | undefined, categories: HomeCategorySummary[]) {
  if (!rawValue || rawValue === 'すべて' || rawValue.toLowerCase() === 'all' || rawValue === '全部') {
    return 'すべて';
  }

  const normalized = normalizeCategoryToken(rawValue);
  const matchedCategory = categories.find((category) =>
    [
      category.id,
      category.name,
      category.nameJa,
      category.nameEn,
      category.nameZh,
    ]
      .filter((value): value is string => typeof value === 'string' && value.trim() !== '')
      .some((value) => normalizeCategoryToken(value) === normalized)
  );

  return matchedCategory?.id || rawValue;
}

type HomeSearchParams = { q?: string; category?: string; minAge?: string; maxAge?: string; mode?: string; library?: string; lang?: string; format?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<HomeSearchParams> }): Promise<Metadata> {
  const params = await searchParams;
  const locale = await getServerLocale();
  const filtered = [params.q, params.category, params.minAge, params.maxAge].some(value => value !== undefined);
  const section = params.library || filtered || params.mode === 'reference' ? 'library' : params.mode === 'learn' ? 'learn' : 'discover';
  const urlForLocale = (lang: string) => homePageUrl(getSiteUrl(), section, lang);
  const canonical = urlForLocale(locale);
  const base = getRootMetadata(locale);
  const title = section === 'learn' ? ({ja:'学ぶ',en:'Learn',zh:'学习'})[locale] : section === 'library' ? ({ja:'コンテンツライブラリ',en:'Content library',zh:'内容库'})[locale] : base.title;
  return {
    ...base, title,
    alternates: { canonical, languages: languageAlternates(urlForLocale) },
    openGraph: { ...base.openGraph, url: canonical },
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

// Server Component (async)
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  const params = await searchParams;
  if (params.mode === 'reference' && !params.library) {
    const lang = ['en','zh'].includes(params.lang || '') ? params.lang : 'ja';
    redirect(`/?library=1&format=concept&lang=${lang}`);
  }
  if (!params.library && params.q === undefined && params.category === undefined && params.minAge === undefined && params.maxAge === undefined) {
    const mode = params.mode === 'learn' || params.mode === 'reference' ? params.mode : 'discover';
    const [concepts, quizzes] = await Promise.all([
      publicConcepts(knowledgeDb),
      knowledgeDb.quiz.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: 6, select: { id: true, imageUrl: true, targetAge: true, translations: { select: { locale: true, title: true, imageUrl: true } } } }),
    ]);
    const todayQuiz = await dailyQuiz(knowledgeDb, quizzes.map(q => q.id));
    return <KnowledgeHome key={mode} mode={mode} concepts={concepts} quizzes={quizzes} dailyQuiz={todayQuiz} />;
  }
  const { env } = await getCloudflareContext({ async: true });
  const prisma = createPrisma(env);
  const { q: rawSearchQuery, category: activeCategory, minAge: minAgeParam, maxAge: maxAgeParam } = params;
  const searchQuery = rawSearchQuery?.normalize('NFKC').trim();
  const { userId: clerkId } = await auth();

  // ログイン中のユーザーがいればその設定・履歴を取得
  let userBookmarks: string[] = [];
  let userHistories: string[] = [];
  let userStatus: { xp: number; level: number; role: string } | undefined = undefined;
  let userHistoryEntries: Array<{ quizId: string; isCorrect: boolean; createdAt: Date }> = [];
  let effectiveAge: number | null = null;

  if (clerkId) {
    // 常に最新のユーザー情報を確保（開発環境の移行等でClerkIDが変わっていても再リンクされる）
    const user = await ensureLocalUser(clerkId, prisma);

    // 改めて詳細情報を取得
    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        xp: true,
        level: true,
        role: true,
        birthDate: true,
        targetAge: true,
        bookmarks: {
          select: { quizId: true },
        },
        histories: {
          select: {
            quizId: true,
            isCorrect: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 200,
        },
      },
    });

    if (fullUser) {
      userBookmarks = fullUser.bookmarks.map((b) => b.quizId);
      userHistories = fullUser.histories.map((h) => h.quizId);
      userHistoryEntries = fullUser.histories.map((h) => ({
        quizId: h.quizId,
        isCorrect: h.isCorrect,
        createdAt: h.createdAt,
      }));
      userStatus = { xp: fullUser.xp, level: fullUser.level, role: fullUser.role };

      // 年齢の計算
      if (fullUser.birthDate) {
        const today = new Date();
        const birth = new Date(fullUser.birthDate);
        effectiveAge = today.getFullYear() - birth.getFullYear();
        if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) {
          effectiveAge--;
        }
      } else if (fullUser.targetAge) {
        effectiveAge = fullUser.targetAge;
      }

      // オンボーディングが未完了（生年月日がない）の場合はオンボーディングへ
      // ただし、ADMINはスキップ可能とする
      if (!fullUser.birthDate && fullUser.role !== 'ADMIN') {
        redirect('/onboarding');
      }
    }
  }
  // 年齢範囲のデフォルト設定
  let defaultMin = 0;
  let defaultMax = 100;
  const isAdmin = userStatus?.role === 'ADMIN';

  if (isAdmin) {
    defaultMin = 0;
    defaultMax = 100;
  } else if (effectiveAge !== null) {
    const defaultRange = getDefaultAgeRangeForUser(effectiveAge);
    defaultMin = defaultRange.min;
    defaultMax = defaultRange.max;
  }

  const parsedMin = minAgeParam ? parseInt(minAgeParam) : NaN;
  const parsedMax = maxAgeParam ? parseInt(maxAgeParam) : NaN;

  const currentMinAge = isNaN(parsedMin) ? defaultMin : parsedMin;
  const currentMaxAge = isNaN(parsedMax) ? defaultMax : parsedMax;

  const allCategories = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
      nameJa: true,
      nameEn: true,
      nameZh: true,
      minAge: true,
      maxAge: true,
      icon: true,
    },
    orderBy: [
      { sortOrder: 'asc' },
      { minAge: 'asc' },
      { createdAt: 'asc' },
    ],
  });
  const resolvedActiveCategory = resolveCategoryParamToId(activeCategory, allCategories);

  const rawQuizzesResult = await prisma.quiz.findMany({
    where: {
      AND: [
        { targetAge: { gte: currentMinAge, lte: currentMaxAge } },
        resolvedActiveCategory && resolvedActiveCategory !== 'すべて'
          ? { categoryId: resolvedActiveCategory }
          : {},
        searchQuery
          ? {
            translations: {
              some: {
                OR: [
                  { title: { contains: searchQuery } },
                  { question: { contains: searchQuery } },
                ],
              },
            },
          }
          : {},
      ],
    },
    include: {
      translations: true,
      _count: {
        select: { histories: true }
      }
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: 48,
  });

  const rawQuizzes = [...rawQuizzesResult];
  const websiteStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Cue',
    url: getAbsoluteUrl('/'),
    image: [getDefaultOgImageUrl()],
    description: 'Learn through multilingual quizzes, logic puzzles, and age-appropriate educational challenges.',
    inLanguage: ['ja', 'en', 'zh'],
  };

  // サイドバー用のカテゴリー（表示されているすべてのジャンルを許可）
  const displayCategoriesRaw = allCategories.filter(c => (c.nameJa || c.name) && (c.nameJa || c.name).trim() !== '');

  // 年齢によるソート (サーバーサイド)
  if (effectiveAge !== null) {
    rawQuizzes.sort((a, b) => {
      const diffA = Math.abs(a.targetAge - effectiveAge);
      const diffB = Math.abs(b.targetAge - effectiveAge);
      return diffA - diffB;
    });
  }

  // Prismaの型からフロントエンド用のQuiz型へマッピング
  const quizzes: Quiz[] = rawQuizzes.map((q: any) => {
    const translationsMap: any = {};
    const jaT = q.translations.find((t: any) => t.locale === 'ja') || {
      title: '名称未設定', question: '問題文がありません', hint: '', answer: '', explanation: null, type: 'TEXT', options: null,
    };

    ['ja', 'en', 'zh'].forEach(loc => {
      const t = q.translations.find((trans: any) => trans.locale === loc);
      translationsMap[loc] = {
        title: t?.title || jaT.title,
        question: t?.question || jaT.question,
        hint: t?.hint || jaT.hint,
        answer: t?.answer || jaT.answer,
        explanation: t?.explanation || jaT.explanation || null,
        type: (t?.type || jaT.type) as 'CHOICE' | 'TEXT',
        options: t?.options ?? jaT.options,
        imageUrl: t?.imageUrl || null,
      };
    });

    return {
      id: q.id,
      category: q.categoryId,
      targetAge: q.targetAge,
      imageUrl: q.imageUrl,
      translations: translationsMap,
      createdAt: q.createdAt.toISOString(),
      viewCount: q._count?.histories || 0,
    };
  });

  const displayCategories = displayCategoriesRaw.map(c => ({
    id: c.id,
    name: c.nameJa || c.name,
    ja: c.nameJa || c.name,
    en: c.nameEn || c.nameJa || c.name,
    zh: c.nameZh || c.nameJa || c.name,
    icon: c.icon,
  }));

  const categoryLabelMap = new Map(
    displayCategories.map((category) => [category.id, category.ja || category.name || category.id])
  );

  const studyRecommendations: StudyRecommendations | undefined = clerkId
    ? (() => {
      const sortedHistoryEntries = [...userHistoryEntries].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
      );
      const quizById = new Map(rawQuizzes.map((quiz) => [quiz.id, quiz]));
      const reviewQuizIds: string[] = [];
      const seenReview = new Set<string>();
      const quizAttemptMap = new Map<string, { total: number; correct: number; wrong: number; latestCorrect: boolean }>();
      const categoryAttemptMap = new Map<string, { total: number; correct: number; wrong: number; focusQuizIds: string[] }>();

      for (const history of sortedHistoryEntries) {
        const relatedQuiz = quizById.get(history.quizId);
        if (!relatedQuiz) continue;

        const quizStats = quizAttemptMap.get(history.quizId) || {
          total: 0,
          correct: 0,
          wrong: 0,
          latestCorrect: history.isCorrect,
        };
        quizStats.total += 1;
        quizStats.correct += history.isCorrect ? 1 : 0;
        quizStats.wrong += history.isCorrect ? 0 : 1;
        if (quizStats.total === 1) {
          quizStats.latestCorrect = history.isCorrect;
        }
        quizAttemptMap.set(history.quizId, quizStats);

        const categoryStats = categoryAttemptMap.get(relatedQuiz.categoryId) || {
          total: 0,
          correct: 0,
          wrong: 0,
          focusQuizIds: [],
        };
        categoryStats.total += 1;
        categoryStats.correct += history.isCorrect ? 1 : 0;
        categoryStats.wrong += history.isCorrect ? 0 : 1;
        if (!history.isCorrect && !categoryStats.focusQuizIds.includes(history.quizId)) {
          categoryStats.focusQuizIds.push(history.quizId);
        }
        categoryAttemptMap.set(relatedQuiz.categoryId, categoryStats);

        if (!history.isCorrect && !seenReview.has(history.quizId)) {
          seenReview.add(history.quizId);
          reviewQuizIds.push(history.quizId);
        }
      }

      const weakCategories: WeakCategoryInsight[] = Array.from(categoryAttemptMap.entries())
        .filter(([, stats]) => stats.total >= 2 && stats.wrong > 0)
        .map(([categoryId, stats]) => ({
          categoryId,
          label: categoryLabelMap.get(categoryId) || categoryId,
          totalAttempts: stats.total,
          correctCount: stats.correct,
          wrongCount: stats.wrong,
          accuracy: Math.round((stats.correct / stats.total) * 100),
          focusQuizIds: stats.focusQuizIds.slice(0, 4),
        }))
        .sort((a, b) => {
          if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
          return b.totalAttempts - a.totalAttempts;
        })
        .slice(0, 3);

      const weakCategoryBoost = new Map(
        weakCategories.map((category, index) => [category.categoryId, (weakCategories.length - index) * 15])
      );

      const dailyQuizIds = rawQuizzes
        .map((quiz) => {
          const attempts = quizAttemptMap.get(quiz.id);
          const isSolved = !!attempts?.correct;
          const isInReview = seenReview.has(quiz.id);
          let score = 0;

          if (!attempts) score += 35;
          if (attempts && !isSolved) score += 20;
          if (isInReview) score += 12;
          score += weakCategoryBoost.get(quiz.categoryId) || 0;
          if (typeof effectiveAge === 'number') {
            score -= Math.abs(quiz.targetAge - effectiveAge);
          }
          if (userBookmarks.includes(quiz.id)) {
            score += 4;
          }

          return { id: quiz.id, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((quiz) => quiz.id);

      const missionQuizIds = rawQuizzes
        .map((quiz) => {
          const attempts = quizAttemptMap.get(quiz.id);
          const wrongCount = attempts?.wrong || 0;
          const correctCount = attempts?.correct || 0;
          const weakBoost = weakCategoryBoost.get(quiz.categoryId) || 0;
          let score = weakBoost + wrongCount * 18 - correctCount * 6;

          if (!attempts) score -= 20;
          if (seenReview.has(quiz.id)) score += 12;
          if (typeof effectiveAge === 'number') {
            score -= Math.abs(quiz.targetAge - effectiveAge);
          }

          return { id: quiz.id, score };
        })
        .filter((quiz) => quiz.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((quiz) => quiz.id);

      const todayLabel = getTodayLabel();
      const todaySolvedQuizIds = new Set(
        sortedHistoryEntries
          .filter((history) => history.isCorrect && history.createdAt.toISOString().slice(0, 10) === todayLabel)
          .map((history) => history.quizId)
      );
      const streakInfo = calculateStreak(sortedHistoryEntries.map((history) => history.createdAt));
      const dailyGoalTarget =
        effectiveAge !== null && effectiveAge <= 9
          ? 3
          : effectiveAge !== null && effectiveAge <= 15
            ? 5
            : 7;

      return {
        todayLabel,
        dailyQuizIds,
        reviewQuizIds: reviewQuizIds.slice(0, 12),
        missionQuizIds,
        weakCategories,
        solvedTodayCount: todaySolvedQuizIds.size,
        dailyGoalTarget,
        currentStreak: streakInfo.currentStreak,
        bestStreak: streakInfo.bestStreak,
        hasStudiedToday: streakInfo.hasStudiedToday,
      };
    })()
    : undefined;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteStructuredData) }}
      />
      <QuizClientWrapper
        initialQuizzes={quizzes}
        concepts={summarizeConcepts(await publicConcepts(prisma))}
        categories={displayCategories}
        userBookmarks={userBookmarks}
        userHistories={userHistories}
        userTargetAge={effectiveAge}
        userStatus={userStatus}
        initialSearchQuery={searchQuery}
        initialCategory={resolvedActiveCategory}
        initialMinAge={currentMinAge}
        initialMaxAge={currentMaxAge}
        studyRecommendations={studyRecommendations}
      />
    </>
  );
}

// Path: app/components/Header.tsx
// Title: Shared Header Component
// Purpose: Reusable header with search, language selector, and user status.
/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ClerkLoaded, ClerkLoading, SignedIn, SignedOut, SignInButton, UserButton, useAuth } from '@clerk/nextjs';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Locale } from '../types';

const DICTIONARY: Record<Locale, { search: string; ranking: string; courses: string; analysis: string; login: string; }> = {
  ja: { search: '解説・クイズを検索', ranking: 'ランキング', courses: 'コース', analysis: '分析', login: 'ログイン' },
  en: { search: 'Search topics and quizzes', ranking: 'Ranking', courses: 'Courses', analysis: 'Analysis', login: 'Log in' },
  zh: { search: '搜索知识与测验', ranking: '排行榜', courses: '课程', analysis: '分析', login: '登录' },
};

type HeaderProps = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  searchQuery?: string;
  onSearchChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  userStatus?: { xp: number; level: number; role: string };
  hideSearch?: boolean;
}

export default function Header({
  locale,
  setLocale,
  userStatus,
  hideSearch = false
}: HeaderProps) {
  const t = DICTIONARY[locale];
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const multiSessionEnabled =
    process.env.NEXT_PUBLIC_CLERK_MULTI_SESSION_ENABLED === 'true';

  const { userId } = useAuth();
  const router = useRouter();
  const [fetchedStatus, setFetchedStatus] = useState(userStatus);
  const currentStatus = userStatus ?? fetchedStatus;
  const currentLocation = useMemo(() => {
    const sp = searchParams?.toString();
    return `${pathname}${sp ? `?${sp}` : ''}`;
  }, [pathname, searchParams]);

  // クライアントサイドでの最新ステータス取得 (同期漏れ対策)
  useEffect(() => {
    if (!mounted || !userId || userStatus) return;

    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/user/status');
        if (res.ok) {
          const data = (await res.json()) as { xp: number; level: number; role: string };
          setFetchedStatus(data);
        } else {
          console.warn('User status fetch non-ok:', res.status);
        }
      } catch (err) {
        console.warn('Failed to fetch user status:', err);
      }
    };

    fetchStatus();
  }, [userId, mounted, userStatus]);

  const prevUserId = useRef<string | null | undefined>(undefined);

  // セッション状態の変化に伴う再取得ロジックを一旦停止 (React 19 の router.refresh 競合回避)
  useEffect(() => {
    prevUserId.current = userId;
  }, [userId]);

  const handleLocaleChange = (nextLocale: Locale) => {
    setLocale(nextLocale);
    const nextParams = new URLSearchParams(searchParams?.toString());
    nextParams.set('lang', nextLocale);
    router.replace(`${pathname}${nextParams.toString() ? `?${nextParams.toString()}` : ''}`, { scroll: false });
    router.refresh();
  };

  const authSkeleton = (
    <div className="h-8 w-20 sm:w-24 rounded-full bg-zinc-100/80 border border-[var(--border)]" aria-hidden="true" />
  );
  
  const addAccountHref = `/sign-in?redirect_url=${encodeURIComponent(currentLocation || '/')}`;
  const userButtonProps = multiSessionEnabled
    ? {
        signInUrl: addAccountHref,
        afterSwitchSessionUrl: currentLocation || '/',
      }
    : {};

  const libraryActive = pathname === '/' && (searchParams.has('library') || ['q','category','minAge','maxAge'].some(key => searchParams.has(key)));
  const mode = libraryActive || pathname.startsWith('/watch') || ['/new','/popular'].includes(pathname) ? 'library' : pathname.startsWith('/concepts') || searchParams.get('mode') === 'learn' ? 'learn' : pathname === '/' && searchParams.get('mode') !== 'reference' ? 'discover' : pathname === '/' ? 'library' : '';
  const labels = {ja:['見つける','学ぶ','ライブラリ'], en:['Discover','Learn','Library'], zh:['发现','学习','内容库']}[locale];
  const links = ['/?mode=discover','/?mode=learn','/?library=1'];
  return <header className="cue-header cue-unified-header">
    <div className="cue-header-top">
      <Link href={`/?lang=${locale}`} className="cue-wordmark" aria-label="Cue">Cue<span aria-hidden="true">.</span></Link>
      {!hideSearch && <form className="cue-global-search" action="/" role="search" method="get">
        <input type="hidden" name="library" value="1"/><input type="hidden" name="lang" value={locale}/>
        <input key={searchParams.get('q') || ''} type="search" name="q" aria-label={t.search} placeholder={t.search} defaultValue={searchParams.get('q') || ''}/>
        <button type="submit" aria-label={({ja:'検索',en:'Search',zh:'搜索'})[locale]}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg></button>
      </form>}
      <div className="cue-header-account">
        <select aria-label="Language / 言語 / 语言" value={locale} onChange={event => handleLocaleChange(event.target.value as Locale)}><option value="ja">日本語</option><option value="en">English</option><option value="zh">简体中文</option></select>
          {mounted ? (
            <>
              <ClerkLoading>{authSkeleton}</ClerkLoading>
              <ClerkLoaded>
                <SignedOut>
                  <SignInButton mode="modal">
                    <button type="button" className="bg-amber-500 hover:bg-amber-600 text-white font-medium py-1.5 sm:py-2 px-3 sm:px-6 rounded-full text-xs sm:text-sm transition-all shadow-lg shadow-amber-500/20 md:hover:scale-105 active:scale-95 whitespace-nowrap safari-no-faux-bold">
                      {t.login}
                    </button>
                  </SignInButton>
                </SignedOut>
                <SignedIn>
                  <UserButton
                    {...userButtonProps}
                    appearance={{ elements: { avatarBox: "w-8 h-8 sm:w-9 sm:h-9 border-2 border-amber-400 shadow-sm" } }}
                  >
                    <UserButton.MenuItems>
                      <UserButton.Link
                        label="プロフィール設定"
                        labelIcon={<img src="/icons/course.svg" alt="" className="w-4 h-4 opacity-70 grayscale" />}
                        href="/onboarding"
                      />
                      {(currentStatus?.role === 'ADMIN' || currentStatus?.role === 'PARENT') && (
                        <UserButton.Link
                          label="管理者ダッシュボード"
                          labelIcon={<img src="/icons/dashboard.svg" alt="" className="w-4 h-4 opacity-70 grayscale" />}
                          href="/admin"
                        />
                      )}
                      {(currentStatus?.role === 'ADMIN' || currentStatus?.role === 'PARENT') && (
                        <UserButton.Link
                          label="ユーザー管理"
                          labelIcon={<img src="/icons/users.svg" alt="" className="w-4 h-4 opacity-70 grayscale" />}
                          href="/admin/users"
                        />
                      )}
                      {(currentStatus?.role === 'ADMIN' || currentStatus?.role === 'PARENT') && (
                        <UserButton.Link
                          label="広告・アフィリエイト"
                          labelIcon={<img src="/icons/ad.svg" alt="" className="w-4 h-4 opacity-70 grayscale" />}
                          href="/admin/adsense"
                        />
                      )}
                      {multiSessionEnabled && (
                        <UserButton.Action
                          label="アカウント切り替え"
                          labelIcon={<img src="/icons/plus.svg" alt="" className="w-4 h-4 opacity-70 grayscale" />}
                          onClick={() => {
                            window.location.href = addAccountHref;
                          }}
                        />
                      )}
                    </UserButton.MenuItems>
                  </UserButton>
                </SignedIn>
              </ClerkLoaded>
            </>
          ) : (
            authSkeleton
          )}

      </div>
    </div>
    <div className="cue-header-bottom">
      <nav aria-label={({ja:'メインナビゲーション',en:'Main navigation',zh:'主导航'})[locale]}>{links.map((href, i) => <Link key={href} href={`${href}&lang=${locale}`} aria-current={mode === ['discover','learn','library'][i] ? 'page' : undefined}>{labels[i]}</Link>)}</nav>
      <details className="cue-study-menu" key={currentLocation}><summary>{({ja:'マイ学習',en:'My learning',zh:'我的学习'})[locale]}</summary><div>
        {currentStatus && <p>Level {currentStatus.level} · {currentStatus.xp} XP</p>}
        {['/courses','/analysis','/ranking'].map((href, i)=><Link key={href} href={`${href}?lang=${locale}`}>{[t.courses,t.analysis,t.ranking][i]}</Link>)}
      </div></details>
    </div>
  </header>;
}

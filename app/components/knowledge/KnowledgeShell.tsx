'use client';
import Link from 'next/link';
import { usePreferredLocale } from '@/app/hooks/usePreferredLocale';
import type { Locale } from '@/app/types';
import styles from './knowledge.module.css';
export function Arrow() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>; }
export default function KnowledgeShell({ children, mode = 'discover' }: {children: React.ReactNode; mode?: string}) {
  const {locale, setLocale} = usePreferredLocale();
  return <div className={styles.shell}><header className={styles.header}><Link href={`/?lang=${locale}`} className={styles.logo}>CUE<span /></Link><nav aria-label={locale === 'ja' ? 'メインナビゲーション' : locale === 'zh' ? '主导航' : 'Main navigation'}>{['discover','learn','reference'].map(m => <Link key={m} aria-current={mode === m ? 'page' : undefined} href={`/?mode=${m}&lang=${locale}`}>{m[0].toUpperCase()+m.slice(1)}</Link>)}</nav><select aria-label="Language / 言語 / 语言" value={locale} onChange={e => setLocale(e.target.value as Locale)}><option value="ja">日本語</option><option value="en">English</option><option value="zh">简体中文</option></select></header>{children}<footer className={styles.footer}><span><b>CUE</b> · {({ja:'知識を、理解に。',en:'Knowledge, understood.',zh:'让知识成为理解。'})[locale]}</span><Link href={`/?library=1&lang=${locale}`}>{({ja:'クイズライブラリ',en:'Quiz library',zh:'测验库'})[locale]} <Arrow /></Link></footer></div>;
}

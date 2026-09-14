'use client';
import { usePreferredLocale } from '@/app/hooks/usePreferredLocale';
import Header from '../Header';
import Footer from '../Footer';
import styles from './knowledge.module.css';
export function Arrow() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>; }
export default function KnowledgeShell({ children, mode = 'discover' }: {children: React.ReactNode; mode?: string}) {
  const {locale, setLocale} = usePreferredLocale();
  return <div className={styles.shell}><Header locale={locale} setLocale={setLocale}/><div className={styles.shellBody} data-mode={mode}>{children}</div><Footer/></div>;
}

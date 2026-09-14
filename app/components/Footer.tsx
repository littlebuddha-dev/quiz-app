'use client';

import Link from 'next/link';
import { usePreferredLocale } from '../hooks/usePreferredLocale';

const COPY = {
  ja: { message: '知るって、世界が広がること。', links: ['見つける', 'ライブラリ', 'プライバシー', '利用規約', 'お問い合わせ'] },
  en: { message: 'A little curiosity. A wider world.', links: ['Discover', 'Library', 'Privacy', 'Terms', 'Contact'] },
  zh: { message: '每一次发现，都让世界更开阔。', links: ['发现', '内容库', '隐私政策', '使用条款', '联系我们'] },
};
const PATHS = ['/?mode=discover', '/?library=1', '/privacy', '/terms', '/contact'];

export default function Footer() {
  const { locale } = usePreferredLocale();
  const t = COPY[locale];
  return <footer className="cue-footer">
    <div className="cue-footer-brand"><Link href="/" className="cue-wordmark">Cue<span aria-hidden="true">.</span></Link><p>{t.message}</p></div>
    <nav aria-label={locale === 'ja' ? 'フッター' : locale === 'en' ? 'Footer' : '页脚'}>{PATHS.map((path, index) => <Link key={path} href={`${path}${path.includes('?') ? '&' : '?'}lang=${locale}`}>{t.links[index]}</Link>)}</nav>
    <small>© Cue Team. All rights reserved.</small>
  </footer>;
}

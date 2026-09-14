'use client';
import { useState } from 'react';
import type { Locale } from '@/app/types';
import { trackDiscovery } from './DiscoveryLink';
import styles from './discovery.module.css';

export default function ShareButton({ title, path, locale }: { title: string; path: string; locale: Locale }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual' | 'shared'>('idle');
  const [manualUrl, setManualUrl] = useState('');
  const copy = {
    ja: { copy: 'リンクをコピー', share: 'この発見をシェア', copied: 'リンクをコピーしました', manual: 'このリンクをコピーして共有できます', shared: '共有しました' },
    en: { copy: 'Copy link', share: 'Share this discovery', copied: 'Link copied', manual: 'Copy this link to share', shared: 'Shared' },
    zh: { copy: '复制链接', share: '分享这个发现', copied: '链接已复制', manual: '复制此链接即可分享', shared: '已分享' },
  }[locale];
  async function share(copyOnly = false) {
    const url = new URL(path, window.location.origin);
    url.search = new URLSearchParams({ lang: locale }).toString();
    try {
      if (!copyOnly && navigator.share) { await navigator.share({ title, url: url.href }); setStatus('shared'); }
      else { await navigator.clipboard.writeText(url.href); setStatus('copied'); }
      trackDiscovery('content_share', 'content', path);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setManualUrl(url.href); setStatus('manual');
    }
  }
  return <div className={styles.share}><button type="button" onClick={() => share()}>{copy.share} ↗</button><button type="button" onClick={() => share(true)}>{copy.copy}</button><span role="status">{status === 'copied' ? copy.copied : status === 'shared' ? copy.shared : status === 'manual' ? copy.manual : ''}</span>{status === 'manual' ? <input aria-label={copy.manual} readOnly value={manualUrl} onFocus={event => event.currentTarget.select()} /> : null}</div>;
}

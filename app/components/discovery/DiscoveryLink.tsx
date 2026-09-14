'use client';
import Link from 'next/link';
import type { ComponentProps } from 'react';

export function trackDiscovery(action: string, placement: string, contentId: string) {
  const analytics = window as Window & { gtag?: (command: string, event: string, params: Record<string, string>) => void };
  // Reuse the site's configured analytics; send no answers, titles or personal data.
  try { analytics.gtag?.('event', action, { placement, content_id: contentId }); } catch { /* Navigation must remain available. */ }
}
export default function DiscoveryLink({ placement, contentId, ...props }: ComponentProps<typeof Link> & { placement: string; contentId: string }) {
  return <Link {...props} onClick={event => { props.onClick?.(event); if (!event.defaultPrevented) trackDiscovery('content_discovery_click', placement, contentId); }} />;
}

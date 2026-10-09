import type { MetadataRoute } from 'next';

function escapeXml(value: string) {
  return value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]!));
}

export function serializeSitemap(entries: MetadataRoute.Sitemap) {
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
  for (const entry of entries) {
    lines.push('<url>', `<loc>${escapeXml(entry.url)}</loc>`);
    if (entry.lastModified) {
      const date = new Date(entry.lastModified);
      if (!Number.isFinite(date.getTime())) throw new Error('Invalid sitemap modification date');
      lines.push(`<lastmod>${date.toISOString()}</lastmod>`);
    }
    for (const [language, url] of Object.entries(entry.alternates?.languages ?? {})) {
      if (!url) continue;
      lines.push(`<xhtml:link rel="alternate" hreflang="${escapeXml(language)}" href="${escapeXml(url)}" />`);
    }
    lines.push('</url>');
  }
  lines.push('</urlset>');
  const xml = lines.join('\n');
  if (new TextEncoder().encode(xml).byteLength > 50 * 1024 * 1024) throw new Error('Sitemap exceeds the 50 MB limit');
  return xml;
}

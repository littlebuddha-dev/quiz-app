import sitemap from '@/lib/site-sitemap';
import { serializeSitemap } from '@/lib/sitemap-xml';

export const dynamic = 'force-dynamic';

export async function GET() {
  // The installed Next metadata serializer interpolates URLs without XML escaping.
  // A Route Handler preserves valid XML for canonical URLs with multiple query parameters.
  return new Response(serializeSitemap(await sitemap()), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
}

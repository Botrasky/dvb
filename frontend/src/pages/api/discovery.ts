import { parseFeed } from '../../../../backend/security-brief-legacy.mjs';
import catalog from '../../lib/discovery.json';
import { validateVideoPreview } from '../../../../backend/video-preview.mjs';

export const prerender = false;

export async function GET() {
  const results = await Promise.allSettled(catalog.sources.map(async source => {
    const response = await fetch(source.feed, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: 'application/atom+xml, application/rss+xml, application/xml' },
    });
    if (!response.ok) return [];
    const xml = await response.text();
    if (xml.length > 1_500_000) return [];
    return parseFeed(xml, source).map((item: { title: string; url: string; date: string; source: string; kind: string; summary: string; image?: string; videoId?: string }) => ({
      ...item,
      category: source.category,
      logo: source.logo,
      image: item.image || source.logo,
    }));
  }));
  const items = results.flatMap(result => result.status === 'fulfilled' ? result.value : []);
  const validated = await Promise.all(items.map(async item => item.category === 'videos'
    ? { ...item, preview: await validateVideoPreview(item.videoId) } : item));
  return Response.json({ items: validated }, {
    headers: {
      'Cache-Control': 'public, max-age=60',
      'Vercel-CDN-Cache-Control': items.length ? 'public, s-maxage=1800, stale-while-revalidate=3600' : 'public, s-maxage=120',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

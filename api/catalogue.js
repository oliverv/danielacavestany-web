/**
 * GET /api/catalogue
 * Returns the current bali.json from GitHub (or seed if not yet committed).
 */
import { decodeBase64, fetchJson } from './_github.js';
import { requireAuth } from './_auth.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'GET') return new Response('Method Not Allowed', { status: 405 });

  const denied = await requireAuth(req);
  if (denied) return denied;

  try {
    const { content } = await fetchJson('content/bali.json');
    const series = JSON.parse(decodeBase64(content));
    return Response.json({ series: [series], media: collectMedia(series) });
  } catch (e) {
    return new Response('GitHub error: ' + e.message, { status: 502 });
  }
}

function collectMedia(series) {
  const out = [];
  for (const ch of series.chapters) {
    for (const p of ch.photos) {
      out.push({ src: p.src, width: p.width, height: p.height });
    }
  }
  return out;
}

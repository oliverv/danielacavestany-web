/**
 * GET /api/catalogue
 * Returns the current bali.json from GitHub (or seed if not yet committed).
 */
import { fetchJson } from './_github.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'GET') return new Response('Method Not Allowed', { status: 405 });

  const auth = req.headers.get('x-editor-auth');
  if (auth !== '1234') return new Response('Unauthorized', { status: 401 });

  try {
    const { content } = await fetchJson('content/bali.json');
    const series = JSON.parse(Buffer.from(content, 'base64').toString('utf8'));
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

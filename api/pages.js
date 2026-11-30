import { decodeBase64, fetchJson } from './_github.js';
import { requireAuth } from './_auth.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'GET') return new Response('Method Not Allowed', { status: 405 });
  const denied = await requireAuth(req);
  if (denied) return denied;
  try {
    const { content } = await fetchJson('content/pages.json');
    return new Response(decodeBase64(content), {
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
    });
  } catch (error) {
    return Response.json({ error: `GitHub error: ${error.message}` }, { status: 502 });
  }
}

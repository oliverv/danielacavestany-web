import { clearSessionCookie } from './_auth.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': clearSessionCookie() } });
}

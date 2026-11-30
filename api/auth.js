import { createSessionCookie, passwordMatches } from './_auth.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
  let password;
  try { ({ password } = await req.json()); } catch { return Response.json({ error: 'Solicitud inválida.' }, { status: 400 }); }
  if (!passwordMatches(password)) {
    return Response.json({ error: 'Contraseña incorrecta.' }, { status: 401 });
  }
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': await createSessionCookie() } });
}

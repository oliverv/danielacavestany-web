const encoder = new TextEncoder();
const COOKIE = 'daniela_admin';

function configured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SECRET);
}

async function signature(value) {
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(process.env.ADMIN_SECRET),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function cookieValue(req) {
  const cookies = req.headers.get('cookie') || '';
  return cookies.split(';').map(part => part.trim()).find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

export async function isAuthenticated(req) {
  if (!configured()) return false;
  const value = cookieValue(req);
  if (!value) return false;
  const [expires, provided] = value.split('.');
  if (!expires || !provided || Number(expires) < Date.now()) return false;
  return provided === await signature(expires);
}

export async function requireAuth(req) {
  if (await isAuthenticated(req)) return null;
  const message = configured() ? 'Unauthorized' : 'ADMIN_PASSWORD and ADMIN_SECRET are not configured';
  return Response.json({ error: message }, { status: configured() ? 401 : 503 });
}

export async function createSessionCookie() {
  const expires = String(Date.now() + 8 * 60 * 60 * 1000);
  return `${COOKIE}=${expires}.${await signature(expires)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800`;
}

export function clearSessionCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function passwordMatches(candidate) {
  if (!configured() || typeof candidate !== 'string') return false;
  const expected = process.env.ADMIN_PASSWORD;
  if (candidate.length !== expected.length) return false;
  let different = 0;
  for (let i = 0; i < expected.length; i++) different |= candidate.charCodeAt(i) ^ expected.charCodeAt(i);
  return different === 0;
}

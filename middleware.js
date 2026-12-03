const encoder = new TextEncoder();
const COOKIE = 'daniela_admin';

async function authenticated(request) {
  if (!process.env.ADMIN_SECRET) return false;
  const raw = request.headers.get('cookie') || '';
  const value = raw.split(';').map(part => part.trim()).find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!value) return false;
  const [expires, provided] = value.split('.');
  if (!expires || !provided || Number(expires) < Date.now()) return false;
  const key = await crypto.subtle.importKey('raw', encoder.encode(process.env.ADMIN_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(expires)));
  const expected = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return provided === expected;
}

export default async function middleware(request) {
  const url = new URL(request.url);
  if (url.pathname === '/admin/studio-sw.js' || url.pathname === '/admin/login' || url.pathname === '/admin/login.html' || url.pathname.startsWith('/admin/admin.css') || url.pathname.startsWith('/admin/login.js')) return;
  if (await authenticated(request)) {
    const editor = url.pathname.match(/^\/(content-editor|editor)(?:\/index\.html|\/)?$/);
    if (editor) {
      url.pathname = editor[1] === 'editor' ? '/admin/series.html' : '/admin/textos.html';
      return Response.redirect(url, 307);
    }
    return;
  }
  return Response.redirect(new URL('/admin/login.html', request.url), 307);
}

export const config = { matcher: ['/admin/:path*', '/editor/:path*', '/content-editor/:path*'] };

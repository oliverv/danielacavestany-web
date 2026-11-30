/**
 * POST /api/upload
 * Multipart or raw image body.
 * Commits the image to public/assets/bali/ on GitHub and returns { src, width, height }.
 *
 * Note: image dimensions are read client-side and sent as query params
 * ?w=<width>&h=<height> since Edge runtime has no image processing libs.
 */
import { commitFile } from './_github.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const auth = req.headers.get('x-editor-auth');
  if (auth !== '1234') return new Response('Unauthorized', { status: 401 });

  const url = new URL(req.url);
  const w = parseInt(url.searchParams.get('w') ?? '0', 10);
  const h = parseInt(url.searchParams.get('h') ?? '0', 10);
  const name = url.searchParams.get('name') ?? ('img-' + Date.now());

  if (!w || !h) return Response.json({ error: 'Faltan dimensiones (w, h).' }, { status: 400 });

  const buf = await req.arrayBuffer();
  if (buf.byteLength > 20_000_000) return Response.json({ error: 'Archivo demasiado grande (máx 20 MB).' }, { status: 413 });

  // Sanitise filename
  const safe = name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
  const ext = (req.headers.get('content-type') ?? '').includes('png') ? 'png' : 'jpg';
  const filename = `${safe}-${Date.now()}.${ext}`;
  const path = `src/public/assets/bali/${filename}`;

  const encoded = Buffer.from(buf).toString('base64');

  try {
    await commitFile(path, encoded, null, `Editor: subir imagen ${filename}`);
    return Response.json({ src: `/assets/bali/${filename}`, width: w, height: h }, { status: 201 });
  } catch (e) {
    return new Response('GitHub error: ' + e.message, { status: 502 });
  }
}

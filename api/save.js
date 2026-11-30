/**
 * POST /api/save
 * Body: { ...series, revision: number }
 * Commits updated bali.json to GitHub, triggering a Vercel redeploy.
 */
import { decodeBase64, encodeBase64, fetchJson, commitFile } from './_github.js';
import { requireAuth } from './_auth.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const denied = await requireAuth(req);
  if (denied) return denied;

  let body;
  try { body = await req.json(); } catch { return new Response('Bad JSON', { status: 400 }); }

  const clientRev = Number(body.revision ?? 0);
  delete body.revision;

  // Validate minimal shape
  if (!body.id || !body.title?.es || !Array.isArray(body.chapters) || body.chapters.length !== 3) {
    return Response.json({ error: 'Datos incompletos.' }, { status: 400 });
  }

  try {
    // Get current SHA so we can do a conflict-safe update
    const { sha, content: existing } = await fetchJson('content/bali.json');
    const current = JSON.parse(decodeBase64(existing));

    // Simple optimistic-concurrency: use clientRev as a counter stored in the JSON
    const serverRev = current._rev ?? 1;
    if (clientRev !== 0 && clientRev !== serverRev) {
      return Response.json(
        { error: 'Otra ventana guardó cambios. Vuelve a abrir la serie.' },
        { status: 409 }
      );
    }

    const next = { ...body, _rev: serverRev + 1 };
    const encoded = encodeBase64(JSON.stringify(next, null, 2));

    await commitFile('content/bali.json', encoded, sha,
      `Editor: actualizar serie ${body.id}`);

    return Response.json({ revision: next._rev });
  } catch (e) {
    return new Response('GitHub error: ' + e.message, { status: 502 });
  }
}

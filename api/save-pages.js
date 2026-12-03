import { commitFile, decodeBase64, encodeBase64, fetchJson } from './_github.js';
import { requireAuth } from './_auth.js';

export const config = { runtime: 'edge' };

const sections = ['home', 'about', 'contact'];
const languages = ['es', 'en'];

export default async function handler(req) {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
  const denied = await requireAuth(req);
  if (denied) return denied;

  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'JSON inválido.' }, { status: 400 }); }
  if (!sections.every(section => languages.every(language => body?.[section]?.[language]))) {
    return Response.json({ error: 'Faltan contenidos de las páginas en ES o EN.' }, { status: 400 });
  }
  for (const section of sections) for (const language of languages) {
    if (Object.values(body[section][language]).some(value => typeof value !== 'string' || !value.trim())) {
      return Response.json({ error: 'Todos los campos son obligatorios.' }, { status: 400 });
    }
  }

  try {
    const { sha, content } = await fetchJson('content/pages.json');
    const current = JSON.parse(decodeBase64(content));
    const clientRev = Number(body._rev || 0);
    const serverRev = Number(current._rev || 1);
    if (clientRev !== serverRev) {
      return Response.json({ error: 'Otra ventana guardó cambios. Recarga antes de continuar.' }, { status: 409 });
    }
    for (const section of sections) for (const language of languages) {
      const expected = Object.keys(current[section][language]);
      if (!expected.every(key => typeof body[section][language][key] === 'string' && body[section][language][key].trim())) {
        return Response.json({ error: 'Faltan campos de la página.' }, { status: 400 });
      }
    }
    body._rev = serverRev + 1;
    const encoded = encodeBase64(JSON.stringify(body, null, 2));
    await commitFile('content/pages.json', encoded, sha, 'Editor: actualizar textos del sitio');
    return Response.json({ revision: body._rev });
  } catch (error) {
    return Response.json({ error: `GitHub error: ${error.message}` }, { status: 502 });
  }
}

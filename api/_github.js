/**
 * Minimal GitHub Contents API helpers.
 * Requires GITHUB_TOKEN env var with contents:write on this repo.
 */

const REPO = 'oliverv/danielacavestany-web';
const BRANCH = 'main';
const BASE = 'https://api.github.com';

function headers() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN not set');
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'daniela-editor/1.0',
    'Content-Type': 'application/json',
  };
}

/** Fetch a file's content + sha from GitHub. */
export async function fetchJson(path) {
  const res = await fetch(
    `${BASE}/repos/${REPO}/contents/${path}?ref=${BRANCH}`,
    { headers: headers() }
  );
  if (!res.ok) throw new Error(`GitHub GET ${path}: ${res.status}`);
  return res.json(); // { content (base64), sha, ... }
}

export function decodeBase64(value) {
  const binary = atob(value.replace(/\s/g, ''));
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeBase64(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Commit a file (create or update). Pass sha=null for new files. */
export async function commitFile(path, contentBase64, sha, message) {
  const body = {
    message,
    content: contentBase64,
    branch: BRANCH,
    ...(sha ? { sha } : {}),
  };
  const res = await fetch(
    `${BASE}/repos/${REPO}/contents/${path}`,
    { method: 'PUT', headers: headers(), body: JSON.stringify(body) }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub PUT ${path}: ${res.status} ${text}`);
  }
  return res.json();
}

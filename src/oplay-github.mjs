import { createHash } from 'node:crypto';
import { validateOplay } from '../site/scripts/build-data.mjs';

const REPOSITORY = 'carloshximenes/meta-optcg';
const API = `https://api.github.com/repos/${REPOSITORY}`;
const FILE = 'data/oplay/latest.json';

async function githubRequest(token, path, options = {}, request = fetch) {
  if (!token?.trim()) throw new Error('Token do GitHub ausente');
  const response = await request(`${API}${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`GitHub: ${options.method ?? 'GET'} ${path.split('?')[0]} retornou HTTP ${response.status}`);
  return response.json();
}

export async function readOplayRevision(token, request = fetch) {
  const metadata = await githubRequest(token, `/contents/${FILE}?ref=main`, {}, request);
  if (!/^[a-f0-9]{40}$/i.test(metadata.sha ?? '')) throw new Error('GitHub: revisão do retrato inválida');
  const blob = await githubRequest(token, `/git/blobs/${metadata.sha}`, {}, request);
  if (blob.encoding !== 'base64' || typeof blob.content !== 'string') {
    throw new Error('GitHub: conteúdo do retrato inválido');
  }
  const snapshot = JSON.parse(Buffer.from(blob.content, 'base64').toString('utf8'));
  validateOplay(snapshot);
  return { sha: metadata.sha, generatedAt: snapshot.generatedAt };
}

export async function publishOplaySnapshot(token, revision, content, request = fetch) {
  const snapshot = JSON.parse(content);
  validateOplay(snapshot);
  if (!/^[a-f0-9]{40}$/i.test(revision?.sha ?? '') || !Number.isFinite(Date.parse(revision.generatedAt))) {
    throw new Error('GitHub: revisão anterior inválida');
  }
  if (Date.parse(snapshot.generatedAt) < Date.parse(revision.generatedAt)) {
    throw new Error('OPlay: retrato novo é mais antigo que o publicado');
  }
  const hash = createHash('sha1')
    .update(`blob ${Buffer.byteLength(content)}\0`)
    .update(content)
    .digest('hex');
  if (hash === revision.sha) return { changed: false };

  await githubRequest(token, `/contents/${FILE}`, {
    method: 'PUT',
    body: JSON.stringify({
      message: 'Atualiza retrato OPlay\n\nCo-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>',
      content: Buffer.from(content).toString('base64'),
      sha: revision.sha,
      branch: 'main',
    }),
  }, request);
  return { changed: true };
}

export async function runOplayJob({ token, collect, verify, request = fetch }) {
  const revision = await readOplayRevision(token, request);
  const content = await collect();
  await verify();
  return publishOplaySnapshot(token, revision, content, request);
}

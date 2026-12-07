import { createServer } from 'node:http';

export function createOplayService({ collect, env = process.env }) {
  if (Object.hasOwn(env, 'OPLAY_GITHUB_TOKEN')) {
    throw new Error('O token do GitHub não pode estar no ambiente do coletor');
  }
  let busy = false;
  return createServer(async (request, response) => {
    request.resume();
    if (request.method !== 'POST' || request.url !== '/collect') {
      response.writeHead(404).end();
      return;
    }
    if (busy) {
      response.writeHead(409).end();
      return;
    }
    busy = true;
    const controller = new AbortController();
    response.on('close', () => {
      if (!response.writableFinished) controller.abort();
    });
    try {
      const content = await collect(controller.signal);
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(content);
    } catch (error) {
      console.error('Falha no serviço de coleta OPlay:', error);
      if (!response.destroyed) response.writeHead(500).end();
    } finally {
      busy = false;
    }
  });
}

export async function requestOplayCollection(url, { maxBytes = 20 * 1024 * 1024, timeoutMs = 480000 } = {}) {
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`Coletor OPlay retornou HTTP ${response.status}`);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > maxBytes) throw new Error('Coletor OPlay excedeu o tamanho máximo do retrato');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

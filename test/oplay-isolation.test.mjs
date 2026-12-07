import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createOplayService, requestOplayCollection } from '../src/oplay-service.mjs';

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return `http://127.0.0.1:${server.address().port}/collect`;
}

test('o coletor recusa iniciar se receber o token do GitHub', () => {
  assert.throws(() => createOplayService({
    env: { OPLAY_GITHUB_TOKEN: 'segredo' },
    collect: async () => '{}',
  }), /token/i);
});

test('o coletor aceita a variável do token explicitamente vazia', (t) => {
  const server = createOplayService({ env: { OPLAY_GITHUB_TOKEN: '' }, collect: async () => '{}' });
  t.after(() => server.close());
  assert.ok(server);
});

test('o publicador recebe o retrato pelo serviço privado', async (t) => {
  const server = createOplayService({ env: {}, collect: async () => '{"format":"OP18"}' });
  t.after(() => server.close());
  const url = await listen(server);
  assert.equal(await requestOplayCollection(url), '{"format":"OP18"}');
});

test('o publicador falha quando a coleta falha', async (t) => {
  t.mock.method(console, 'error', () => {});
  const server = createOplayService({
    env: {},
    collect: async () => { throw new Error('coleta indisponível'); },
  });
  t.after(() => server.close());
  const url = await listen(server);
  await assert.rejects(requestOplayCollection(url), /HTTP 500/);
});

test('o coletor não inicia uma segunda coleta simultânea', async (t) => {
  let release;
  const blocked = new Promise((resolve) => { release = resolve; });
  const server = createOplayService({ env: {}, collect: () => blocked });
  t.after(() => server.close());
  const url = await listen(server);
  const first = requestOplayCollection(url);
  await once(server, 'request');
  await assert.rejects(requestOplayCollection(url), /HTTP 409/);
  release('{}');
  assert.equal(await first, '{}');
});

test('o publicador rejeita respostas acima do limite', async (t) => {
  const server = createOplayService({ env: {}, collect: async () => 'x'.repeat(1025) });
  t.after(() => server.close());
  const url = await listen(server);
  await assert.rejects(requestOplayCollection(url, { maxBytes: 1024 }), /tamanho/i);
});

test('cancelar a solicitação interrompe a coleta para permitir outra execução', { timeout: 2000 }, async (t) => {
  t.mock.method(console, 'error', () => {});
  let started;
  const collecting = new Promise((resolve) => { started = resolve; });
  let stopped;
  const cancelled = new Promise((resolve) => { stopped = resolve; });
  let calls = 0;
  const server = createOplayService({
    env: {},
    collect: (signal) => {
      if (++calls > 1) return Promise.resolve('{}');
      return new Promise((resolve, reject) => {
        started();
        signal.addEventListener('abort', () => {
          stopped();
          reject(new Error('coleta cancelada'));
        }, { once: true });
      });
    },
  });
  t.after(() => server.close());
  const url = await listen(server);
  const controller = new AbortController();
  const request = fetch(url, { method: 'POST', signal: controller.signal }).catch(() => {});
  await collecting;
  controller.abort();
  await cancelled;
  await request;
  assert.equal(await requestOplayCollection(url), '{}');
});

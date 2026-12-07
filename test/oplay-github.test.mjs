import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as github from '../src/oplay-github.mjs';
import { createOplayService, requestOplayCollection } from '../src/oplay-service.mjs';
import { once } from 'node:events';

const snapshot = readFileSync(new URL('./fixtures/oplay.json', import.meta.url), 'utf8');
const sha = (text) => createHash('sha1')
  .update(`blob ${Buffer.byteLength(text)}\0`)
  .update(text)
  .digest('hex');
const response = (status, json) => new Response(JSON.stringify(json), { status });

test('obtém a revisão atual e não publica um retrato idêntico', async () => {
  const calls = [];
  const request = async (url, options) => {
    calls.push({ url, options });
    if (url.includes('/contents/')) return response(200, { sha: sha(snapshot) });
    return response(200, { encoding: 'base64', content: Buffer.from(snapshot).toString('base64') });
  };
  const revision = await github.readOplayRevision('token-teste', request);
  assert.equal(revision.sha, sha(snapshot));
  assert.equal(revision.generatedAt, JSON.parse(snapshot).generatedAt);
  const result = await github.publishOplaySnapshot('token-teste', revision, snapshot, request);
  assert.equal(result.changed, false);
  assert.equal(calls.length, 2);
  assert.ok(calls.every(({ options }) => options.headers.Authorization === 'Bearer token-teste'));
});

test('não sobrescreve uma atualização concorrente nem republica dados antigos', async () => {
  const original = JSON.parse(snapshot);
  const newer = JSON.stringify({ ...original, generatedAt: '2026-12-03T11:00:18.742Z' });
  const oldRevision = { sha: sha(snapshot), generatedAt: original.generatedAt };
  const calls = [];
  const conflict = async (url, options) => {
    calls.push({ url, options });
    return response(409, { message: 'Conflict' });
  };

  await assert.rejects(github.publishOplaySnapshot('token-teste', oldRevision, newer, conflict), /409/);
  assert.equal(calls.length, 1);
  assert.equal(JSON.parse(calls[0].options.body).sha, oldRevision.sha);

  const latestRevision = { sha: sha(newer), generatedAt: '2026-12-03T11:00:18.742Z' };
  await assert.rejects(github.publishOplaySnapshot('token-teste', latestRevision, snapshot, conflict), /antigo/i);
  assert.equal(calls.length, 1);
});

test('publica somente o retrato validado usando a revisão anterior', async () => {
  const updated = JSON.stringify({ ...JSON.parse(snapshot), generatedAt: '2026-12-03T11:00:18.742Z' });
  const revision = { sha: sha(snapshot), generatedAt: JSON.parse(snapshot).generatedAt };
  let published;
  const request = async (url, options) => {
    published = { url, options };
    return response(200, {});
  };

  assert.deepEqual(await github.publishOplaySnapshot('token-teste', revision, updated, request), { changed: true });
  const body = JSON.parse(published.options.body);
  assert.equal(published.options.method, 'PUT');
  assert.equal(body.sha, revision.sha);
  assert.equal(body.branch, 'main');
  assert.equal(Buffer.from(body.content, 'base64').toString('utf8'), updated);
});

test('não publica quando a validação do projeto falha', async () => {
  const calls = [];
  const request = async (url, options) => {
    calls.push(options.method ?? 'GET');
    if (url.includes('/contents/')) return response(200, { sha: sha(snapshot) });
    return response(200, { encoding: 'base64', content: Buffer.from(snapshot).toString('base64') });
  };
  await assert.rejects(github.runOplayJob({
    token: 'token-teste',
    request,
    collect: async () => snapshot,
    verify: async () => { throw new Error('testes falharam'); },
  }), /testes falharam/);
  assert.deepEqual(calls, ['GET', 'GET']);
});

test('não publica quando o serviço isolado de coleta falha', async (t) => {
  t.mock.method(console, 'error', () => {});
  const server = createOplayService({
    env: {},
    collect: async () => { throw new Error('coleta indisponível'); },
  });
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/collect`;
  const calls = [];
  const request = async (target, options) => {
    calls.push(options.method ?? 'GET');
    if (target.includes('/contents/')) return response(200, { sha: sha(snapshot) });
    return response(200, { encoding: 'base64', content: Buffer.from(snapshot).toString('base64') });
  };
  await assert.rejects(github.runOplayJob({
    token: 'token-teste',
    request,
    collect: () => requestOplayCollection(url),
    verify: async () => assert.fail('não deve verificar após falha na coleta'),
  }), /HTTP 500/);
  assert.deepEqual(calls, ['GET', 'GET']);
});

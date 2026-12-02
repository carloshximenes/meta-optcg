import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { saveTournaments, loadTournaments, saveCards } from '../src/store.mjs';
import { fetchJson } from '../src/fetch.mjs';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/tournaments.json', import.meta.url)));
const cards = JSON.parse(readFileSync(new URL('./fixtures/cards.json', import.meta.url)));

test('saveTournaments devolve só os ids novos', () => {
  const dir = mkdtempSync(join(tmpdir(), 'meta-'));
  const tres = fixtures.slice(0, 3);
  assert.deepEqual(saveTournaments(tres, dir).sort(), tres.map((t) => t.id).sort());
  assert.deepEqual(saveTournaments(tres, dir), []);
  assert.deepEqual(saveTournaments(fixtures, dir), ['t-total']);
  assert.equal(loadTournaments(dir).length, 4);
});

test('saveTournaments regrava torneio alterado sem contá-lo como novo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'meta-'));
  saveTournaments(fixtures, dir);
  const mudado = { ...fixtures[0], player_count: 112 };
  assert.deepEqual(saveTournaments([mudado], dir), []);
  assert.equal(loadTournaments(dir).find((t) => t.id === mudado.id).player_count, 112);
});

test('saveCards guarda só os campos necessários', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'meta-')), 'cards.json');
  saveCards(cards, file);
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  assert.deepEqual(Object.keys(saved[0]).sort(), ['_defaultImagePath', 'card_code', 'category', 'color', 'cost', 'counter', 'name']);
});

function servidor(status, body, type) {
  return new Promise((resolve) => {
    const s = createServer((_, res) => {
      res.writeHead(status, { 'content-type': type });
      res.end(body);
    }).listen(0, () => resolve(s));
  });
}

test('fetchJson falha com "bloqueio" quando o site devolve HTML', async () => {
  const s = await servidor(403, '<html>Just a moment...</html>', 'text/html');
  await assert.rejects(fetchJson(`http://localhost:${s.address().port}/`), /bloqueio.*403/);
  s.close();
});

test('fetchJson falha com "bloqueio" quando o 200 não é JSON', async () => {
  const s = await servidor(200, '<html>challenge</html>', 'text/html');
  await assert.rejects(fetchJson(`http://localhost:${s.address().port}/`), /bloqueio.*200/);
  s.close();
});

test('fetchJson devolve o JSON', async () => {
  const s = await servidor(200, '[1,2]', 'application/json');
  assert.deepEqual(await fetchJson(`http://localhost:${s.address().port}/`), [1, 2]);
  s.close();
});

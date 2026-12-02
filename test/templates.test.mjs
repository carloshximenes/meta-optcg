import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summaryHtml, decksHtml, top8Of } from '../src/images/templates.mjs';
import { selectForImages } from '../src/images/select.mjs';

const ts = JSON.parse(readFileSync(new URL('./fixtures/tournaments.json', import.meta.url)));
const cards = JSON.parse(readFileSync(new URL('./fixtures/cards.json', import.meta.url)));
const byCode = Object.fromEntries(cards.map((c) => [c.card_code, c]));
const chinoize = ts[0];

test('summaryHtml traz cabeçalho, barras e Top 8', () => {
  const html = summaryHtml(chinoize, byCode);
  assert.match(html, /ChinoizeCup #142/);
  assert.match(html, /01\/12\/2026/);
  assert.match(html, /111 jogadores/);
  assert.match(html, /mirkosp95/);
  assert.match(html, /Buggy/); // nome do líder vindo das cartas
  assert.match(html, /Outros/);
  assert.doesNotMatch(html, /p9</); // 9º lugar não entra no Top 8
});

test('summaryHtml escapa HTML de nomes de jogador', () => {
  const t = structuredClone(chinoize);
  t.tournament_results[0].player_name = '<b>x</b>';
  assert.match(summaryHtml(t, byCode), /&lt;b&gt;x&lt;\/b&gt;/);
});

test('decksHtml monta 4 blocos de deck com imagens das cartas', () => {
  const html = decksHtml(chinoize, top8Of(chinoize).slice(0, 4), byCode);
  assert.equal(html.match(/class="deck"/g).length, 4);
  assert.match(html, /https:\/\/img\.egmanevents\.com\/optcg\/EB05-021-r1792938164686\.webp/);
  assert.match(html, /LilyKei/);
});

test('decksHtml avisa quando a lista não foi publicada', () => {
  const t = structuredClone(chinoize);
  t.tournament_results[0].deck_list_url = null;
  assert.match(decksHtml(t, top8Of(t).slice(0, 1), byCode), /lista não publicada/);
});

test('selectForImages ignora o backfill antigo e outros formatos', () => {
  const today = new Date('2026-12-02T12:00:00Z');
  const ids = ts.map((t) => t.id);
  const sel = selectForImages(ids, ts, { format: 'OP18', imageMaxAgeDays: 3 }, today);
  assert.deepEqual(sel.map((t) => t.id), ['t-chinoize-142', 't-alicante']); // sem OP17 nem "Total Leader Data"
  assert.deepEqual(selectForImages(ids, ts, { format: 'OP18', imageMaxAgeDays: 1 }, today).map((t) => t.id), ['t-chinoize-142']);
  assert.deepEqual(selectForImages([], ts, { format: 'OP18', imageMaxAgeDays: 3 }, today), []);
});

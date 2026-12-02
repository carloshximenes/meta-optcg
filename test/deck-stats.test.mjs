import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckStats } from '../site/src/deck-stats.js';

const cards = {
  L: { name: 'Líder', category: 'Leader', colors: ['Green', 'Purple'], cost: null, counter: 0 },
  A: { name: 'A', category: 'Character', colors: ['Purple'], cost: 1, counter: 1000 },
  B: { name: 'B', category: 'Character', colors: ['Green'], cost: 5, counter: 2000 },
  C: { name: 'C', category: 'Character', colors: ['Purple'], cost: 10, counter: 0 },
  E: { name: 'E', category: 'Event', colors: ['Purple'], cost: 0, counter: 0 },
  S: { name: 'S', category: 'Stage', colors: ['Green'], cost: 2, counter: null },
};
const deck = [
  { code: 'L', qty: 1 },
  { code: 'A', qty: 4 },
  { code: 'B', qty: 4 },
  { code: 'C', qty: 2 },
  { code: 'E', qty: 3 },
  { code: 'S', qty: 1 },
  { code: 'X', qty: 2 }, // carta desconhecida
];

test('deckStats ignora o líder e soma pelas quantidades', () => {
  const s = deckStats(deck, 'L', cards);
  assert.equal(s.total, 16);
  assert.equal(s.unknown, 2);
  // custo 0..10+ (índice 10 = 10 ou mais), só cartas conhecidas
  assert.deepEqual(s.curve, [3, 4, 1, 0, 0, 4, 0, 0, 0, 0, 2]);
  assert.equal(s.avgCost, Math.round(((0 * 3 + 1 * 4 + 2 * 1 + 5 * 4 + 10 * 2) / 14) * 10) / 10); // 3.3
  assert.deepEqual(s.colors, [
    { color: 'Purple', count: 9 },
    { color: 'Green', count: 5 },
  ]);
  assert.deepEqual(s.types, { Character: 10, Event: 3, Stage: 1 });
  assert.deepEqual(s.counter, { plus1000: 4, plus2000: 4, none: 6 });
});

test('deckStats de deck vazio não quebra', () => {
  const s = deckStats([], 'L', cards);
  assert.equal(s.total, 0);
  assert.equal(s.avgCost, null);
  assert.deepEqual(s.curve, Array(11).fill(0));
});

test('deckGroups separa em Líder, Personagens, Eventos e Stages, por custo', async () => {
  const { deckGroups } = await import('../site/src/deck-stats.js');
  const g = deckGroups(deck, 'L', cards);
  assert.deepEqual(g.map((x) => [x.key, x.count]), [
    ['Leader', 1],
    ['Character', 10],
    ['Event', 3],
    ['Stage', 1],
    ['Other', 2],
  ]);
  assert.deepEqual(g[1].cards.map((c) => c.code), ['A', 'B', 'C']); // custo 1, 5, 10
});

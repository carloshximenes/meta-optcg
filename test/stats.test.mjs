import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coverage, leaderStats, consensusList } from '../src/stats.mjs';

const ts = JSON.parse(readFileSync(new URL('./fixtures/tournaments.json', import.meta.url)));
const opts = { format: 'OP18', minCoverage: 0.9 };

test('coverage aguenta dados faltando', () => {
  assert.equal(coverage(ts[0]), 1);
  assert.ok(coverage(ts[1]) < 0.1);
  assert.equal(coverage(ts[2]), 0); // player_count null e sem leader_breakdown
});

test('leaderStats do Buggy em OP18', () => {
  const buggy = leaderStats(ts, opts).find((r) => r.leader === 'OP09-042');
  assert.deepEqual(buggy, {
    leader: 'OP09-042',
    participations: 70, // 10 + 60; o "Total Leader Data" fica de fora
    participationsBase: 10, // só o torneio com cobertura >= 0,9
    topCut: 24, // inclui "OP09-42 Buggy" normalizado
    top32: 21,
    top16: 13,
    top8: 8,
    top4: 3,
    wins: 1,
    conversion: 0.3,
  });
});

test('leaderStats ordena por topCut', () => {
  const rows = leaderStats(ts, opts);
  assert.equal(rows[0].leader, 'OP09-042');
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].topCut >= rows[i].topCut);
});

test('Top 32 sem dados é null, não 0; conversão sem base é null', () => {
  const [xebec] = leaderStats(ts, { format: 'OP17', minCoverage: 0.9 });
  assert.equal(xebec.leader, 'OP17-039');
  assert.equal(xebec.top32, null);
  assert.equal(xebec.top8, 8);
  assert.equal(xebec.conversion, null);
});

test('consensusList do Buggy', () => {
  const { decks, cards } = consensusList(ts, { format: 'OP18', leader: 'OP09-042' });
  assert.equal(decks, 20);
  assert.equal(cards.find((c) => c.code === 'OP09-042'), undefined); // o líder não entra na lista
  assert.deepEqual(cards.find((c) => c.code === 'EB05-021'), { code: 'EB05-021', inclusion: 1, avgCopies: 4 });
  assert.deepEqual(cards.find((c) => c.code === 'OP18-051'), { code: 'OP18-051', inclusion: 1, avgCopies: 3.9 });
  assert.deepEqual(cards.find((c) => c.code === 'OP09-060'), { code: 'OP09-060', inclusion: 0.05, avgCopies: 4 });
  assert.equal(cards.at(-1).code, 'OP09-060');
});

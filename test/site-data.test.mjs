import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSiteData } from '../site/scripts/build-data.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const QUIET = { GITHUB_OUTPUT: '', GITHUB_STEP_SUMMARY: '' };

function dataDir() {
  const data = mkdtempSync(join(tmpdir(), 'data-'));
  for (const FORMAT of ['OP18', 'OP17']) {
    execFileSync(process.execPath, ['--no-warnings', 'src/sync.mjs'], {
      cwd: ROOT,
      env: { ...process.env, ...QUIET, MOCK_DIR: 'test/fixtures', SKIP_IMAGES: '1', DATA_DIR: data, OUT_DIR: mkdtempSync(join(tmpdir(), 'out-')), FORMAT },
      stdio: 'pipe',
    });
  }
  return data;
}

test('buildSiteData gera edições, dados por edição e cartas usadas', () => {
  const out = mkdtempSync(join(tmpdir(), 'site-'));
  const { editions } = buildSiteData(dataDir(), out);
  assert.deepEqual(editions, ['OP18', 'OP17']); // mais nova primeiro
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'editions.json'), 'utf8')), ['OP18', 'OP17']);

  const op18 = JSON.parse(readFileSync(join(out, 'OP18.json'), 'utf8'));
  assert.equal(op18.format, 'OP18');
  assert.deepEqual(op18.tournaments.map((t) => t.id), ['t-chinoize-142', 't-alicante']); // sem "Total Leader Data", mais recente primeiro
  const t = op18.tournaments[0];
  assert.equal(t.players, 111);
  assert.equal(t.results[0].player, 'mirkosp95');
  assert.equal(t.results[0].leader, 'OP09-042');
  assert.equal(t.results[5].leader, 'OP09-042'); // "OP09-42 Buggy" normalizado
  assert.deepEqual(t.results[1].deck[0], { code: 'OP11-040', qty: 1 });
  assert.equal(t.breakdown.find((b) => b.leader === null).count, 52); // "Other"
  assert.equal(op18.stats.leaders[0].leader, 'OP09-042');
  assert.ok(op18.stats.consensus['OP09-042'].cards.length > 0);

  const cards = JSON.parse(readFileSync(join(out, 'cards.json'), 'utf8'));
  assert.deepEqual(cards['OP09-042'], { name: 'Buggy', colors: ['Blue'], category: 'Leader', cost: null, counter: null, image: 'OP09-042.webp' });
  assert.equal(cards['EB05-021'].cost, 2);
  assert.equal(cards['EB05-021'].counter, 1000);
  assert.equal(cards['EB05-021'].image, 'EB05-021-r1792938164686.webp');
});

test('buildSiteData sem dados gera lista vazia', () => {
  const out = mkdtempSync(join(tmpdir(), 'site-'));
  assert.deepEqual(buildSiteData(mkdtempSync(join(tmpdir(), 'vazio-')), out).editions, []);
});

test('publica retrato OPlay separadamente e preserva todos os seus dados', () => {
  const data = dataDir();
  const out = mkdtempSync(join(tmpdir(), 'site-'));
  mkdirSync(join(data, 'oplay'), { recursive: true });
  const snapshot = JSON.parse(readFileSync(join(ROOT, 'test/fixtures/oplay.json'), 'utf8'));
  writeFileSync(join(data, 'oplay', 'latest.json'), JSON.stringify(snapshot));
  buildSiteData(data, out);
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'oplay.json'), 'utf8')), snapshot);
  assert.equal(JSON.parse(readFileSync(join(out, 'OP18.json'), 'utf8')).tournaments.length, 2);
});

test('recusa retrato OPlay incompleto', () => {
  const data = mkdtempSync(join(tmpdir(), 'oplay-'));
  mkdirSync(join(data, 'oplay'), { recursive: true });
  writeFileSync(join(data, 'oplay', 'latest.json'), JSON.stringify({ format: 'OP18', slice: {} }));
  assert.throws(() => buildSiteData(data, mkdtempSync(join(tmpdir(), 'site-'))), /oplay/i);
});

test('recusa retrato OPlay com detalhes de deck incompletos', () => {
  const data = mkdtempSync(join(tmpdir(), 'oplay-'));
  mkdirSync(join(data, 'oplay'), { recursive: true });
  const snapshot = JSON.parse(readFileSync(join(ROOT, 'test/fixtures/oplay.json'), 'utf8'));
  delete snapshot.decks['fmt|top20|OP09-042'].c;
  writeFileSync(join(data, 'oplay', 'latest.json'), JSON.stringify(snapshot));
  assert.throws(() => buildSiteData(data, mkdtempSync(join(tmpdir(), 'site-'))), /oplay/i);
});

test('recusa tier list OPlay que omite um líder do retrato', () => {
  const data = mkdtempSync(join(tmpdir(), 'oplay-'));
  mkdirSync(join(data, 'oplay'), { recursive: true });
  const snapshot = JSON.parse(readFileSync(join(ROOT, 'test/fixtures/oplay.json'), 'utf8'));
  snapshot.tier.pop();
  writeFileSync(join(data, 'oplay', 'latest.json'), JSON.stringify(snapshot));
  assert.throws(() => buildSiteData(data, mkdtempSync(join(tmpdir(), 'site-'))), /oplay/i);
});

test('publica levantamentos Ranked por data sem misturá-los aos torneios', () => {
  const data = dataDir();
  const out = mkdtempSync(join(tmpdir(), 'site-'));
  const dir = join(data, 'ranked', 'OP18');
  mkdirSync(dir, { recursive: true });
  const snapshot = (date) => ({
    format: 'OP18', date, source: 'Teste',
    ranking: [{ rank: 1, leader: 'OP09-042', matches: 10, wins: 6, losses: 4, rating: 9, winRate: 60 }],
    matchups: { columns: ['OP09-042', 'OP11-040'], rows: [{ leader: 'OP09-042', winRates: [50, 60] }] },
  });
  for (const date of ['2026-11-20', '2026-11-26']) {
    writeFileSync(join(dir, `${date}.json`), JSON.stringify(snapshot(date)));
  }
  buildSiteData(data, out);
  const ranked = JSON.parse(readFileSync(join(out, 'ranked.json'), 'utf8'));
  assert.deepEqual(ranked.map((r) => r.date), ['2026-11-26', '2026-11-20']);
  assert.deepEqual(ranked[0].matchups.rows[0].winRates, [50, 60]);
  const op18 = JSON.parse(readFileSync(join(out, 'OP18.json'), 'utf8'));
  assert.equal(op18.tournaments.length, 2);
  assert.equal(op18.stats.leaders[0].leader, 'OP09-042');
  const cards = JSON.parse(readFileSync(join(out, 'cards.json'), 'utf8'));
  assert.ok(cards['OP11-040']);
});

test('recusa matriz Ranked com quantidade incorreta de valores', () => {
  const data = mkdtempSync(join(tmpdir(), 'ranked-'));
  const dir = join(data, 'ranked', 'OP18');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, '2026-11-26.json'), JSON.stringify({
    format: 'OP18', date: '2026-11-26', source: 'Teste', ranking: [],
    matchups: { columns: ['OP09-042', 'OP11-040'], rows: [{ leader: 'OP09-042', winRates: [50] }] },
  }));
  assert.throws(() => buildSiteData(data, mkdtempSync(join(tmpdir(), 'site-'))), /ranked|matriz/i);
});

test('recusa datas Ranked inexistentes para não afetar a ordenação', () => {
  const data = mkdtempSync(join(tmpdir(), 'ranked-'));
  const dir = join(data, 'ranked', 'OP18');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, '2026-02-30.json'), JSON.stringify({
    format: 'OP18', date: '2026-02-30', source: 'Teste', ranking: [],
    matchups: { columns: [], rows: [] },
  }));
  assert.throws(() => buildSiteData(data, mkdtempSync(join(tmpdir(), 'site-'))), /ranked|data/i);
});

test('recusa líderes repetidos nas linhas da matriz Ranked', () => {
  const data = mkdtempSync(join(tmpdir(), 'ranked-'));
  const dir = join(data, 'ranked', 'OP18');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, '2026-11-26.json'), JSON.stringify({
    format: 'OP18', date: '2026-11-26', source: 'Teste', ranking: [],
    matchups: {
      columns: ['OP09-042'],
      rows: [{ leader: 'OP09-042', winRates: [50] }, { leader: 'OP09-042', winRates: [60] }],
    },
  }));
  assert.throws(() => buildSiteData(data, mkdtempSync(join(tmpdir(), 'site-'))), /ranked|matriz/i);
});

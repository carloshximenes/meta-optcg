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

test('publicação do site acompanha atualizações Ranked na branch principal', () => {
  const workflow = readFileSync(join(ROOT, '.github/workflows/site.yml'), 'utf8');
  const push = workflow.match(/^  push:\n((?:    .*\n)+)/m)?.[1];
  assert.ok(push, 'Gatilho push não encontrado');
  assert.match(push, /branches:.*\bmain\b/);
  assert.match(push, /['"]data\/ranked\/\*\*['"]/);
});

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

test('publica dados do simulador com amostras e oponentes fora da lista de líderes', () => {
  const data = mkdtempSync(join(tmpdir(), 'ranked-'));
  const out = mkdtempSync(join(tmpdir(), 'site-'));
  mkdirSync(join(data, 'ranked'), { recursive: true });
  const snapshot = {
    source: 'https://stats.tcgmatchmaking.com/api/matchups/lw', format: 'LW - Standard',
    extracted_at: '2026-12-03T17:33:11.614Z', total_matches: 10,
    leaders: [{
      leader: 'OP09-042', name: 'Buggy', overall_wr: 60, total_games: 10, wins: 6, losses: 4,
      popularity: 10, first_games_sample: 2, first_wr: 50, second_games_sample: 0, second_wr: null,
      matchups: [{ opponent: 'Mobile', opponent_name: null, games: 5, wins: 3, losses: 2, wr: 60,
        first_games: 2, first_wr: 50, second_games: 0, second_wr: null }],
    }],
  };
  writeFileSync(join(data, 'ranked', 'matchups_lw.json'), JSON.stringify(snapshot));
  const legacyDir = join(data, 'ranked', 'OP18');
  mkdirSync(legacyDir);
  writeFileSync(join(legacyDir, '2026-11-26.json'), JSON.stringify({
    format: 'OP18', date: '2026-11-26', source: 'Teste', ranking: [],
    matchups: { columns: [], rows: [] },
  }));
  buildSiteData(data, out);
  const snapshots = JSON.parse(readFileSync(join(out, 'ranked.json'), 'utf8'));
  assert.equal(snapshots.length, 1);
  const [ranked] = snapshots;
  assert.equal(ranked.date, '2026-12-03');
  assert.equal(ranked.format, 'LW - Standard');
  assert.deepEqual(ranked.simulator, snapshot);

  snapshot.leaders[0].matchups[0].wins = 9;
  writeFileSync(join(data, 'ranked', 'matchups_lw.json'), JSON.stringify(snapshot));
  assert.throws(() => buildSiteData(data, out), /ranked/i);
});

test('publica ranking de jogadores e inclui cartas das decklists sem alterar os confrontos', () => {
  const data = mkdtempSync(join(tmpdir(), 'leaderboard-'));
  const out = mkdtempSync(join(tmpdir(), 'site-'));
  mkdirSync(join(data, 'ranked'), { recursive: true });
  const player = {
    rank: 1, player_id: 1, username: 'jogador', display_name: 'Jogador', country: null,
    rating: 2000, wins: 3, losses: 2, matches: 5, win_rate: 60, leader_most_played: 'OP09-042',
    top_leaders: [{ leader: 'OP09-042', name: 'Buggy', matches: 5, win_rate: 60 }],
    decklists: [{ leader: 'OP09-042', leader_name: 'Buggy', games: 2,
      last_played: '2026-11-20T12:00:00Z', deck_size: 4, deck_code: '1xOP09-042\n4xOP09-048',
      cards: [{ card: 'OP09-048', qty: 4 }] }],
  };
  const snapshot = {
    source: 'https://stats.tcgmatchmaking.com/api/leaderboard/mode_0',
    game_mode: 'Ranked Standard', snapshot_at: '2026-12-03T17:35:46Z',
    global: { total_ranked_players: 100, snapshot_at: '2026-12-03T20:13:07Z', top100: [
      player, { ...player, rank: 100, player_id: 100, leader_most_played: null, top_leaders: [], decklists: [] },
    ] },
    brazil: { country: 'Brazil', total_ranked_players: 1, top20: [player] },
  };
  writeFileSync(join(data, 'ranked', 'leaderboard_standard.json'), JSON.stringify(snapshot));
  writeFileSync(join(data, 'cards.json'), JSON.stringify([{ card_code: 'OP09-048', name: 'Carta', color: [] }]));
  buildSiteData(data, out);
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'ranked-leaderboard.json'), 'utf8')), snapshot);
  assert.equal(JSON.parse(readFileSync(join(out, 'cards.json'), 'utf8'))['OP09-048'].name, 'Carta');
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'ranked.json'), 'utf8')), []);

  player.decklists[0].cards[0].qty = -1;
  writeFileSync(join(data, 'ranked', 'leaderboard_standard.json'), JSON.stringify(snapshot));
  assert.throws(() => buildSiteData(data, out), /ranking.*jogadores/i);
});

test('cartas estruturadas do ranking global correspondem aos códigos dos decks', () => {
  const snapshot = JSON.parse(readFileSync('data/ranked/leaderboard_standard.json', 'utf8'));
  for (const player of snapshot.global.top100) for (const deck of player.decklists) {
    const expected = new Map();
    for (const line of deck.deck_code.split('\n')) {
      const match = /^(\d+)x([A-Za-z0-9-]+)$/.exec(line);
      assert.ok(match, `Código de carta inválido: ${line}`);
      const [, quantity, code] = match;
      if (code !== deck.leader) expected.set(code, (expected.get(code) ?? 0) + Number(quantity));
    }
    assert.deepEqual(new Map(deck.cards.map(({ card, qty }) => [card, qty])), expected);
  }
});

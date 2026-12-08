// Prepara os dados do site a partir de data/: um JSON por edição + as cartas usadas.
// Uso: node site/scripts/build-data.mjs [pasta-data] [pasta-saida]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeLeader, parseDeckUrl, deckUrlOf } from '../../src/normalize.mjs';
import { coverage } from '../../src/stats.mjs';

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));

export function validateOplay(snapshot, path = 'retrato OPlay') {
  const { slice, decks, ap, tier, matrix } = snapshot;
  const nonnegative = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  const validLeader = (leader) => {
    if (!leader || typeof leader.l !== 'string' || !leader.l || !Array.isArray(leader.m)
      || ![leader.g, leader.w, leader.u, leader.gf, leader.wf, leader.dl].every(nonnegative)
      || leader.w > leader.g || leader.gf > leader.g || leader.wf > leader.gf
      || leader.m.some((matchup) => !matchup || typeof matchup.o !== 'string'
        || ![matchup.g, matchup.w, matchup.gf, matchup.wf].every(nonnegative))) return false;
    const key = `fmt|top20|${leader.l}`;
    const deck = decks?.[key];
    const details = ap?.[key];
    return Array.isArray(deck?.c) && Array.isArray(deck.d)
      && deck.c.every((card) => card && typeof card.c === 'string' && nonnegative(card.g)
        && Array.isArray(card.q) && card.q.every((pair) => Array.isArray(pair) && pair.length === 2 && pair.every(nonnegative)))
      && deck.d.every((item) => item && Array.isArray(item.k) && item.k.every((code) => typeof code === 'string')
        && [item.g, item.u, item.w].every(nonnegative))
      && Array.isArray(details?.cv) && details.cv.every((turn) => turn && [turn.t, turn.f, turn.n].every(nonnegative)
        && Array.isArray(turn.o) && turn.o.every((pair) => Array.isArray(pair) && typeof pair[0] === 'string' && nonnegative(pair[1])))
      && [details.mi?.n, details.mi?.k].every(nonnegative) && Array.isArray(details.mi.c)
      && details.mi.c.every((card) => Array.isArray(card) && typeof card[0] === 'string' && card.slice(1).length >= 3 && card.slice(1).every(nonnegative));
  };
  if (!snapshot.format || snapshot.source !== 'OPlayTCG' || snapshot.scope !== 'top20'
    || !snapshot.url || !Number.isFinite(Date.parse(snapshot.generatedAt))
    || (snapshot.collectedAt !== undefined && (typeof snapshot.collectedAt !== 'string'
      || !Number.isFinite(Date.parse(snapshot.collectedAt))))
    || !Number.isFinite(slice?.n) || slice.n <= 0 || !Array.isArray(slice.leaders) || !slice.leaders.length
    || !decks || !ap || !snapshot.cards || !Array.isArray(tier) || tier.length < 2
    || !Array.isArray(matrix) || matrix.length < 2 || !Array.isArray(matrix[0])
    || matrix.some((row) => !Array.isArray(row) || row.length !== matrix[0].length)
    || slice.leaders.some((leader) => !validLeader(leader))
    || new Set(slice.leaders.map((leader) => leader.l)).size !== slice.leaders.length
    || tier.some((row) => !row || !Array.isArray(row.cells) || !Array.isArray(row.images))) {
    throw new Error(`Retrato OPlay inválido ou incompleto: ${path}`);
  }
  const tierCodes = tier.slice(1).filter((row) => row.cells.length > 1)
    .map((row) => row.images[0]?.src?.match(/((?:OP|ST|EB|P)-?\d+-\d+)\.webp/i)?.[1]);
  if (tierCodes.length !== slice.leaders.length || new Set(tierCodes).size !== tierCodes.length
    || slice.leaders.some((leader) => !tierCodes.includes(leader.l))
    || tier.slice(1).some((row) => row.cells.length !== 1 && row.cells.length !== 10)) {
    throw new Error(`Tier list OPlay inválida ou incompleta: ${path}`);
  }
}

function loadOplay(dataDir, used) {
  const path = join(dataDir, 'oplay', 'latest.json');
  if (!existsSync(path)) return null;
  const snapshot = readJson(path);
  validateOplay(snapshot, path);
  const { slice, decks } = snapshot;
  for (const leader of slice.leaders) {
    used.add(leader.l);
    for (const matchup of leader.m) if (matchup.o) used.add(matchup.o);
    for (const card of decks[`fmt|top20|${leader.l}`].c ?? []) if (card.c) used.add(card.c);
  }
  return snapshot;
}

function loadRanked(dataDir, used) {
  const root = join(dataDir, 'ranked');
  if (!existsSync(root)) return [];
  const snapshots = [];
  const simulatorPath = join(root, 'matchups_lw.json');
  if (existsSync(simulatorPath)) {
    const simulator = readJson(simulatorPath);
    const count = (n) => Number.isInteger(n) && n >= 0;
    const rate = (n) => n === null || (typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100);
    const text = (s) => typeof s === 'string' && s.length > 0;
    const optionalText = (s) => s == null || typeof s === 'string';
    const validRecord = (total, wins, losses) => [total, wins, losses].every(count) && total === wins + losses;
    const validMatchup = (m) => m && text(m.opponent) && optionalText(m.opponent_name) && validRecord(m.games, m.wins, m.losses)
      && rate(m.wr) && m.wr !== null && count(m.first_games) && m.first_games <= m.games && rate(m.first_wr)
      && count(m.second_games) && m.second_games <= m.games && rate(m.second_wr);
    const validLeader = (l) => l && text(l.leader) && optionalText(l.name) && validRecord(l.total_games, l.wins, l.losses)
      && rate(l.overall_wr) && l.overall_wr !== null && rate(l.popularity) && l.popularity !== null
      && count(l.first_games_sample) && l.first_games_sample <= l.total_games && rate(l.first_wr)
      && count(l.second_games_sample) && l.second_games_sample <= l.total_games && rate(l.second_wr)
      && Array.isArray(l.matchups) && l.matchups.every(validMatchup)
      && new Set(l.matchups.map((m) => m.opponent)).size === l.matchups.length;
    if (!simulator || !text(simulator.source) || !text(simulator.format)
      || typeof simulator.extracted_at !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(simulator.extracted_at)
      || !Number.isFinite(Date.parse(simulator.extracted_at))
      || !count(simulator.total_matches) || !Array.isArray(simulator.leaders) || !simulator.leaders.length
      || !simulator.leaders.every(validLeader)
      || new Set(simulator.leaders.map((l) => l.leader)).size !== simulator.leaders.length) {
      throw new Error(`Levantamento Ranked do simulador inválido: ${simulatorPath}`);
    }
    for (const leader of simulator.leaders) {
      used.add(leader.leader);
      for (const matchup of leader.matchups) used.add(matchup.opponent);
    }
    snapshots.push({
      format: simulator.format, date: simulator.extracted_at.slice(0, 10),
      source: 'TCG Matchmaking', simulator,
    });
  }
  return snapshots;
}

function loadRankedLeaderboard(dataDir, used) {
  const path = join(dataDir, 'ranked', 'leaderboard_standard.json');
  if (!existsSync(path)) return null;
  const snapshot = readJson(path);
  const text = (value) => typeof value === 'string' && value.length > 0;
  const optionalText = (value) => value == null || typeof value === 'string';
  const count = (value) => Number.isInteger(value) && value >= 0;
  const rate = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
  const timestamp = (value) => text(value) && Number.isFinite(Date.parse(value));
  const validDeck = (deck) => deck && text(deck.leader) && optionalText(deck.leader_name)
    && count(deck.games) && timestamp(deck.last_played) && count(deck.deck_size) && text(deck.deck_code)
    && Array.isArray(deck.cards) && deck.cards.every((card) => card && text(card.card) && count(card.qty) && card.qty > 0)
    && new Set(deck.cards.map((card) => card.card)).size === deck.cards.length
    && deck.cards.reduce((sum, card) => sum + card.qty, 0) === deck.deck_size;
  const validPlayer = (player) => player && count(player.rank) && player.rank > 0 && count(player.player_id)
    && text(player.username) && text(player.display_name) && optionalText(player.country)
    && typeof player.rating === 'number' && Number.isFinite(player.rating)
    && [player.wins, player.losses, player.matches].every(count) && player.wins + player.losses === player.matches
    && rate(player.win_rate) && (player.leader_most_played === null || text(player.leader_most_played)) && Array.isArray(player.top_leaders)
    && player.top_leaders.every((leader) => leader && text(leader.leader) && optionalText(leader.name)
      && count(leader.matches) && rate(leader.win_rate))
    && Array.isArray(player.decklists) && player.decklists.every(validDeck);
  const validScope = (scope, key, limit) => scope && count(scope.total_ranked_players) && Array.isArray(scope[key])
    && scope[key].length <= limit && scope[key].every(validPlayer)
    && new Set(scope[key].map((player) => player.rank)).size === scope[key].length
    && new Set(scope[key].map((player) => player.player_id)).size === scope[key].length;
  if (!snapshot || !text(snapshot.source) || !text(snapshot.game_mode) || !timestamp(snapshot.snapshot_at)
    || !validScope(snapshot.global, 'top100', 100) || !timestamp(snapshot.global.snapshot_at)
    || !validScope(snapshot.brazil, 'top20', 20)) {
    throw new Error(`Ranking Ranked de jogadores inválido: ${path}`);
  }
  for (const player of [...snapshot.global.top100, ...snapshot.brazil.top20]) {
    if (player.leader_most_played) used.add(player.leader_most_played);
    for (const leader of player.top_leaders) used.add(leader.leader);
    for (const deck of player.decklists) {
      used.add(deck.leader);
      for (const card of deck.cards) used.add(card.card);
    }
  }
  return snapshot;
}

function slimTournament(t) {
  const breakdown = new Map();
  for (const l of t.leader_breakdown ?? []) {
    const leader = normalizeLeader(l.deck_type);
    breakdown.set(leader, (breakdown.get(leader) ?? 0) + (Number(l.count) || 0));
  }
  return {
    id: t.id,
    name: t.tournament_name,
    date: t.start_date,
    eventType: t.event_type ?? null,
    players: t.player_count ?? null,
    rounds: t.rounds ?? null,
    source: t.source ?? null,
    coverage: Math.round(coverage(t) * 1000) / 1000,
    breakdown: [...breakdown.entries()].map(([leader, count]) => ({ leader, count })).sort((a, b) => b.count - a.count),
    results: (t.tournament_results ?? [])
      .slice()
      .sort((a, b) => (a.result_order ?? a.placement) - (b.result_order ?? b.placement))
      .map((r) => ({
        placement: r.placement,
        player: r.player_name,
        leader: normalizeLeader(r.deck_type),
        deck: parseDeckUrl(deckUrlOf(r)),
        deckUrl: deckUrlOf(r),
      })),
  };
}

/** @returns {{editions: string[]}} */
export function buildSiteData(dataDir, outDir) {
  mkdirSync(outDir, { recursive: true });
  const allCards = existsSync(join(dataDir, 'cards.json')) ? readJson(join(dataDir, 'cards.json')) : [];
  const byCode = Object.fromEntries(allCards.map((c) => [c.card_code, c]));
  const used = new Set();
  const editions = [];
  const ranked = loadRanked(dataDir, used);
  const rankedLeaderboard = loadRankedLeaderboard(dataDir, used);
  const oplay = loadOplay(dataDir, used);

  const dirs = existsSync(dataDir)
    ? readdirSync(dataDir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(dataDir, d.name, 'tournaments')))
    : [];
  for (const { name: format } of dirs) {
    const tdir = join(dataDir, format, 'tournaments');
    const tournaments = readdirSync(tdir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => readJson(join(tdir, f)))
      .filter((t) => t.event_type !== 'Total Leader Data')
      .map(slimTournament)
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.name.localeCompare(b.name));
    const statsFile = join(dataDir, format, 'stats.json');
    const stats = existsSync(statsFile) ? readJson(statsFile) : { leaders: [], consensus: {} };

    for (const t of tournaments) {
      for (const b of t.breakdown) if (b.leader) used.add(b.leader);
      for (const r of t.results) {
        if (r.leader) used.add(r.leader);
        for (const c of r.deck) used.add(c.code);
      }
    }
    for (const l of stats.leaders ?? []) used.add(l.leader);

    writeFileSync(join(outDir, `${format}.json`), JSON.stringify({ format, lastDate: tournaments[0]?.date ?? null, checkedAt: new Date().toISOString(), stats, tournaments }));
    editions.push({ format, lastDate: tournaments[0]?.date ?? '' });
  }

  const cards = {};
  for (const code of [...used].sort()) {
    const c = byCode[code];
    if (c) {
      cards[code] = {
        name: c.name,
        colors: c.color ?? [],
        category: c.category ?? null,
        cost: c.cost ?? null,
        counter: c.counter ?? null,
        image: c._defaultImagePath ?? `${code}.webp`,
      };
    }
  }
  writeFileSync(join(outDir, 'cards.json'), JSON.stringify(cards));
  writeFileSync(join(outDir, 'ranked.json'), JSON.stringify(ranked));
  writeFileSync(join(outDir, 'ranked-leaderboard.json'), JSON.stringify(rankedLeaderboard));
  writeFileSync(join(outDir, 'oplay.json'), JSON.stringify(oplay));

  const ordered = editions.sort((a, b) => b.lastDate.localeCompare(a.lastDate) || b.format.localeCompare(a.format)).map((e) => e.format);
  writeFileSync(join(outDir, 'editions.json'), JSON.stringify(ordered));
  return { editions: ordered };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const dataDir = process.argv[2] ?? join(root, 'data');
  const outDir = process.argv[3] ?? join(root, 'site', 'public', 'data');
  const { editions } = buildSiteData(dataDir, outDir);
  console.log(`Dados do site gerados em ${outDir}: ${editions.join(', ') || 'nenhuma edição'}`);
}

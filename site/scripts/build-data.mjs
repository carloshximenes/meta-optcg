// Prepara os dados do site a partir de data/: um JSON por edição + as cartas usadas.
// Uso: node site/scripts/build-data.mjs [pasta-data] [pasta-saida]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeLeader, parseDeckUrl, deckUrlOf } from '../../src/normalize.mjs';
import { coverage } from '../../src/stats.mjs';

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));

function loadOplay(dataDir, used) {
  const path = join(dataDir, 'oplay', 'latest.json');
  if (!existsSync(path)) return null;
  const snapshot = readJson(path);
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
  for (const dir of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    const format = dir.name;
    for (const name of readdirSync(join(root, format)).filter((f) => f.endsWith('.json'))) {
      const path = join(root, format, name);
      const snapshot = readJson(path);
      const { date, ranking, matchups } = snapshot;
      const percent = (n) => n === null || (typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100);
      const timestamp = Date.parse(`${date}T00:00:00Z`);
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(timestamp)
        && new Date(timestamp).toISOString().slice(0, 10) === date;
      if (snapshot.format !== format || !validDate || name !== `${date}.json`
        || !snapshot.source || !Array.isArray(ranking) || !Array.isArray(matchups?.columns) || !Array.isArray(matchups?.rows)
        || matchups.columns.some((code) => typeof code !== 'string' || !code)
        || new Set(matchups.columns).size !== matchups.columns.length
        || new Set(matchups.rows.map((row) => row.leader)).size !== matchups.rows.length
        || matchups.rows.some((row) => typeof row.leader !== 'string' || !row.leader || !Array.isArray(row.winRates)
          || row.winRates.length !== matchups.columns.length || row.winRates.some((n) => !percent(n)))
        || ranking.some((r) => !Number.isInteger(r.rank) || r.rank < 1 || typeof r.leader !== 'string' || !r.leader
          || ![r.matches, r.wins, r.losses].every((n) => Number.isInteger(n) && n >= 0)
          || r.matches !== r.wins + r.losses || typeof r.rating !== 'number' || !Number.isFinite(r.rating) || !percent(r.winRate))) {
        throw new Error(`Levantamento Ranked inválido ou matriz inconsistente: ${path}`);
      }
      for (const item of ranking) used.add(item.leader);
      for (const code of matchups.columns) used.add(code);
      for (const row of matchups.rows) used.add(row.leader);
      snapshots.push(snapshot);
    }
  }
  return snapshots.sort((a, b) => b.date.localeCompare(a.date) || b.format.localeCompare(a.format));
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

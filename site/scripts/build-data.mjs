// Prepara os dados do site a partir de data/: um JSON por edição + as cartas usadas.
// Uso: node site/scripts/build-data.mjs [pasta-data] [pasta-saida]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeLeader, parseDeckUrl, deckUrlOf } from '../../src/normalize.mjs';
import { coverage } from '../../src/stats.mjs';

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));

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

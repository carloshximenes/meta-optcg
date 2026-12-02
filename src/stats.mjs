// Estatísticas por líder e lista consenso, calculadas a partir dos torneios brutos.
import { normalizeLeader, parseDeckUrl, deckUrlOf } from './normalize.mjs';
import { matchesFormat } from './store.mjs';

const CUTS = [32, 16, 8, 4];
const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d;

/** Fração dos jogadores com líder registrado (0 quando não dá para saber). */
export function coverage(t) {
  const total = (t.leader_breakdown ?? []).reduce((s, l) => s + (Number(l.count) || 0), 0);
  return t.player_count > 0 ? total / t.player_count : 0;
}

const inFormat = (ts, format) =>
  ts.filter((t) => matchesFormat(t, format) && t.event_type !== 'Total Leader Data');

/**
 * Uma linha por líder: participações, entradas em cada corte do top e conversão.
 * topN conta só torneios que publicaram pelo menos N resultados (senão null).
 * conversion usa só torneios com coverage >= minCoverage.
 */
export function leaderStats(tournaments, { format, minCoverage }) {
  const ts = inFormat(tournaments, format);
  const rows = new Map();
  const row = (leader) => {
    if (!rows.has(leader)) {
      rows.set(leader, { leader, participations: 0, participationsBase: 0, topCut: 0, topCutBase: 0, top32: 0, top16: 0, top8: 0, top4: 0, wins: 0 });
    }
    return rows.get(leader);
  };
  const hasCut = Object.fromEntries(CUTS.map((n) => [n, ts.some((t) => (t.tournament_results ?? []).length >= n)]));

  for (const t of ts) {
    const base = coverage(t) >= minCoverage;
    for (const l of t.leader_breakdown ?? []) {
      const leader = normalizeLeader(l.deck_type);
      if (!leader) continue;
      const r = row(leader);
      r.participations += Number(l.count) || 0;
      if (base) r.participationsBase += Number(l.count) || 0;
    }
    const results = t.tournament_results ?? [];
    for (const res of results) {
      const leader = normalizeLeader(res.deck_type);
      if (!leader) continue;
      const r = row(leader);
      r.topCut++;
      if (base) r.topCutBase++;
      if (res.placement === 1) r.wins++;
      for (const n of CUTS) if (results.length >= n && res.placement <= n) r[`top${n}`]++;
    }
  }

  return [...rows.values()]
    .map(({ topCutBase, ...r }) => {
      for (const n of CUTS) if (!hasCut[n]) r[`top${n}`] = null;
      return { ...r, conversion: r.participationsBase > 0 ? round(topCutBase / r.participationsBase) : null };
    })
    .sort((a, b) => b.topCut - a.topCut || b.participations - a.participations);
}

/**
 * Lista consenso de um líder: para cada carta, fração das listas que a usam
 * e média de cópias entre essas listas. O próprio líder fica de fora.
 */
export function consensusList(tournaments, { format, leader }) {
  const decks = [];
  for (const t of inFormat(tournaments, format)) {
    for (const res of t.tournament_results ?? []) {
      if (normalizeLeader(res.deck_type) !== leader) continue;
      const cards = parseDeckUrl(deckUrlOf(res));
      if (cards.length) decks.push(cards);
    }
  }
  const agg = new Map();
  for (const deck of decks) {
    for (const { code, qty } of deck) {
      if (normalizeLeader(code) === leader) continue;
      const a = agg.get(code) ?? { n: 0, copies: 0 };
      a.n++;
      a.copies += qty;
      agg.set(code, a);
    }
  }
  const cards = [...agg.entries()]
    .map(([code, a]) => ({ code, inclusion: round(a.n / decks.length), avgCopies: round(a.copies / a.n, 2) }))
    .sort((a, b) => b.inclusion - a.inclusion || b.avgCopies - a.avgCopies || a.code.localeCompare(b.code));
  return { decks: decks.length, cards };
}

// Carregamento dos dados gerados por scripts/build-data.mjs e funções de apoio.

const BASE = import.meta.env.BASE_URL;
export const CARD_IMAGE_BASE = 'https://img.egmanevents.com/optcg/';

async function getJson(path) {
  const res = await fetch(`${BASE}data/${path}`);
  if (!res.ok) throw new Error(`Não consegui carregar ${path} (HTTP ${res.status})`);
  return res.json();
}

export const loadEditions = () => getJson('editions.json');
export const loadCards = () => getJson('cards.json');
export const loadEdition = (format) => getJson(`${encodeURIComponent(format)}.json`);

export const COLOR_HEX = {
  Red: '#e5484d',
  Green: '#30a46c',
  Blue: '#3e63dd',
  Purple: '#8e4ec6',
  Black: '#8b8d98',
  Yellow: '#f5d90a',
};

export const EVENT_PT = {
  'Large Official Event': 'Oficial grande',
  'Small Official Event': 'Oficial pequeno',
  'Unofficial Event': 'Não oficial',
};

export function cardImage(code, cards) {
  return CARD_IMAGE_BASE + (cards?.[code]?.image ?? `${code}.webp`);
}

export function leaderName(code, cards) {
  if (!code) return 'Outros';
  return cards?.[code]?.name ?? code;
}

export function leaderColors(code, cards) {
  return (cards?.[code]?.colors ?? []).map((c) => COLOR_HEX[c] ?? '#71717a');
}

/** Fundo com a(s) cor(es) do líder, para barras e marcadores. */
export function colorFill(code, cards) {
  const cs = leaderColors(code, cards);
  if (!cs.length) return '#52525b';
  return cs.length === 1 ? cs[0] : `linear-gradient(90deg, ${cs.join(', ')})`;
}

export const dateBR = (iso) => (iso ? iso.split('-').reverse().join('/') : '—');

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function dateParts(iso) {
  if (!iso) return { day: '—', month: '' };
  const [, m, d] = iso.split('-');
  return { day: String(Number(d)), month: MESES[Number(m) - 1] };
}

export const pct = (n, digits = 0) => (n == null ? '—' : `${(n * 100).toFixed(digits).replace('.', ',')}%`);

/** Participação de cada líder somando todos os torneios da edição (com "Outros"). */
export function metaShare(tournaments, limit = 15) {
  const m = new Map();
  let total = 0;
  for (const t of tournaments) {
    for (const b of t.breakdown) {
      total += b.count;
      m.set(b.leader, (m.get(b.leader) ?? 0) + b.count);
    }
  }
  const outros = m.get(null) ?? 0;
  m.delete(null);
  const sorted = [...m.entries()].map(([leader, count]) => ({ leader, count })).sort((a, b) => b.count - a.count);
  const top = sorted.slice(0, limit);
  const resto = outros + sorted.slice(limit).reduce((s, r) => s + r.count, 0);
  if (resto) top.push({ leader: null, count: resto });
  return { rows: top.map((r) => ({ ...r, share: total ? r.count / total : 0 })), total };
}

/** Todas as decklists publicadas da edição, com o torneio de origem. */
export function allDecks(tournaments) {
  return tournaments.flatMap((t) =>
    t.results.filter((r) => r.deck.length).map((r) => ({ ...r, tournament: t })),
  );
}

/** Cartas do deck com o líder primeiro (códigos diferentes são cartas diferentes, mesmo com o mesmo nome). */
export function deckSorted(deck, leader) {
  return [...deck].sort((a, b) => (a.code === leader ? -1 : b.code === leader ? 1 : 0));
}

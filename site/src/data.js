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
export const loadRanked = () => getJson('ranked.json');
export const loadRankedLeaderboard = () => getJson('ranked-leaderboard.json');
export const loadOplay = () => getJson('oplay.json');

export const COLOR_HEX = {
  Red: '#ef5a55',
  Green: '#2fc47a',
  Blue: '#5aa6f2',
  Purple: '#aa7bfe',
  Black: '#000000',
  Yellow: '#f2c14e',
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

export const normalizeSearch = (value) => (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function leaderColors(code, cards) {
  return (cards?.[code]?.colors ?? []).map((c) => COLOR_HEX[c] ?? '#71717a');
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

/** "há 2 h", "há 3 dias": tempo desde um instante ISO. */
export function since(iso, now = Date.now()) {
  if (!iso) return null;
  const min = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return `há ${h} h`;
  return `há ${Math.round(h / 24)} dias`;
}

/** Amostra pequena: conversão calculada com menos de 10 participações. */
export const SMALL_SAMPLE = 10;

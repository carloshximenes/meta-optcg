// Normalização dos dados sujos que vêm do Egman Deck Builder.

const CODE_RE = /^([A-Z]+\d*)-(\d+)/i;

/**
 * Converte o `deck_type` do site num identificador de líder estável.
 * "OP09-81" → "OP09-081", "OP11-041 Nami" → "OP11-041", "Other"/vazio → null.
 * Sem código reconhecível, devolve o texto limpo (ex.: "Vinsmoke Reiju").
 * @param {string|null|undefined} raw
 * @returns {string|null}
 */
export function normalizeLeader(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s || s.toLowerCase() === 'other') return null;
  const m = s.match(CODE_RE);
  if (!m) return s;
  return `${m[1].toUpperCase()}-${m[2].padStart(3, '0')}`;
}

/**
 * Lê as cartas de um link do deckbuilder (`?deck=CODE:QTD,...`).
 * @param {string|null|undefined} url
 * @returns {{code: string, qty: number}[]}
 */
export function parseDeckUrl(url) {
  if (!url) return [];
  let deck;
  try {
    deck = new URL(url).searchParams.get('deck');
  } catch {
    return [];
  }
  if (!deck) return [];
  const out = [];
  for (const part of deck.split(',')) {
    const [code, qty] = part.split(':');
    const n = Number(qty);
    if (code && Number.isInteger(n) && n > 0) out.push({ code: code.trim().toUpperCase(), qty: n });
  }
  return out;
}

/** Primeiro link de decklist de um resultado (o site manda array ou null). */
export function deckUrlOf(result) {
  const u = result?.deck_list_url;
  if (Array.isArray(u)) return u[0] ?? null;
  return typeof u === 'string' ? u : null;
}

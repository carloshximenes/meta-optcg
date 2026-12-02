// Leitura dos endpoints do Egman Deck Builder.

export const TOURNAMENTS_URL = 'https://deckbuilder.egmanevents.com/api/tournaments/optcg';
export const CARDS_URL = 'https://deckbuilder.egmanevents.com/api/cards/optcg';
export const CARD_IMAGE_BASE = 'https://img.egmanevents.com/optcg/';

const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

/**
 * Busca um endpoint JSON. Lança erro com "bloqueio" se a resposta não for
 * um 200 com JSON válido (ex.: página de desafio da Cloudflare).
 * @param {string} url
 */
export async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  const body = await res.text();
  if (!res.ok) throw new Error(`Possível bloqueio ao ler ${url}: HTTP ${res.status}`);
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(`Possível bloqueio ao ler ${url}: HTTP ${res.status} sem JSON (${body.slice(0, 80)})`);
  }
}

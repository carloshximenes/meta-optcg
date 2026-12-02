// Armazenamento bruto: um JSON por torneio, que é a fonte de verdade do histórico.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const safeId = (id) => String(id).replace(/[^\w.-]/g, '_');

/**
 * Grava cada torneio em `<dir>/<id>.json` quando é novo ou mudou.
 * @returns {string[]} ids que não existiam antes
 */
export function saveTournaments(list, dir) {
  mkdirSync(dir, { recursive: true });
  const novos = [];
  for (const t of list) {
    if (!t?.id) continue;
    const file = join(dir, `${safeId(t.id)}.json`);
    const json = JSON.stringify(t, null, 2) + '\n';
    if (!existsSync(file)) {
      novos.push(t.id);
      writeFileSync(file, json);
    } else if (readFileSync(file, 'utf8') !== json) {
      writeFileSync(file, json);
    }
  }
  return novos;
}

export function loadTournaments(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
}

const CARD_FIELDS = ['card_code', 'name', 'category', 'color', 'cost', 'counter', '_defaultImagePath'];

export function saveCards(cards, file) {
  mkdirSync(dirname(file), { recursive: true });
  const slim = cards
    .filter((c) => c?.card_code)
    .map((c) => Object.fromEntries(CARD_FIELDS.map((k) => [k, c[k] ?? null])))
    .sort((a, b) => a.card_code.localeCompare(b.card_code));
  const json = JSON.stringify(slim, null, 1) + '\n';
  if (!existsSync(file) || readFileSync(file, 'utf8') !== json) writeFileSync(file, json);
}

export function loadCards(file) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}

/** O torneio é da edição pedida? (mesmo valor do `?format=` da URL do site) */
export function matchesFormat(t, format) {
  return String(t?.format ?? '').trim().toUpperCase() === String(format ?? '').trim().toUpperCase();
}

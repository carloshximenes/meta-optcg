import { matchesFormat } from '../store.mjs';

// Quais torneios novos ganham imagens (evita gerar centenas na primeira importação).

const DAY = 24 * 60 * 60 * 1000;

export function selectForImages(newIds, tournaments, { format, imageMaxAgeDays }, today = new Date()) {
  const ids = new Set(newIds);
  const limite = today.getTime() - imageMaxAgeDays * DAY;
  return tournaments
    .filter((t) => ids.has(t.id) && matchesFormat(t, format) && t.event_type !== 'Total Leader Data')
    .filter((t) => t.start_date && Date.parse(`${t.start_date}T23:59:59Z`) >= limite)
    .sort((a, b) => b.start_date.localeCompare(a.start_date));
}

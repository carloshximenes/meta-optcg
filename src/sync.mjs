// Ponto de entrada: `npm run sync`.
// Coleta → guarda os brutos → reconstrói base e estatísticas → gera imagens dos torneios novos.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchJson, TOURNAMENTS_URL, CARDS_URL } from './fetch.mjs';
import { saveTournaments, loadTournaments, saveCards, loadCards } from './store.mjs';
import { buildDatabase } from './db.mjs';
import { leaderStats, consensusList } from './stats.mjs';
import { selectForImages } from './images/select.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATA = join(ROOT, 'data');
const OUT = join(ROOT, 'out');
const config = JSON.parse(readFileSync(join(ROOT, 'config.json'), 'utf8'));

async function load(name, url) {
  // MOCK_DIR=test/fixtures permite rodar sem internet (lê <name>.json do diretório).
  if (process.env.MOCK_DIR) return JSON.parse(readFileSync(join(ROOT, process.env.MOCK_DIR, `${name}.json`), 'utf8'));
  return fetchJson(url);
}

function writeStats(tournaments, cards) {
  const names = Object.fromEntries(cards.map((c) => [c.card_code, c.name]));
  const leaders = leaderStats(tournaments, config).map((r) => ({ ...r, name: names[r.leader] ?? r.leader }));
  const consensus = {};
  for (const r of leaders.filter((l) => l.topCut > 0)) {
    const c = consensusList(tournaments, { format: config.format, leader: r.leader });
    consensus[r.leader] = { decks: c.decks, cards: c.cards.map((x) => ({ ...x, name: names[x.code] ?? x.code })) };
  }
  const doFormato = tournaments.filter((t) => t.format === config.format && t.event_type !== 'Total Leader Data');
  const stats = {
    format: config.format,
    minCoverage: config.minCoverage,
    tournaments: doFormato.length,
    lastTournamentDate: doFormato.map((t) => t.start_date).sort().at(-1) ?? null,
    leaders,
    consensus,
  };
  mkdirSync(join(DATA, 'stats'), { recursive: true });
  writeFileSync(join(DATA, 'stats', `${config.format}.json`), JSON.stringify(stats, null, 1) + '\n');
}

function report(lines, outputs) {
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
  }
}

async function main() {
  // 1) Coleta. Se falhar, sai aqui sem tocar em nenhum dado.
  let rawTournaments, rawCards;
  try {
    [rawTournaments, rawCards] = await Promise.all([load('tournaments', TOURNAMENTS_URL), load('cards', CARDS_URL)]);
    if (!Array.isArray(rawTournaments) || !rawTournaments.length) throw new Error('lista de torneios vazia ou inválida');
    if (!Array.isArray(rawCards) || !rawCards.length) throw new Error('lista de cartas vazia ou inválida');
  } catch (e) {
    report([`## ❌ Coleta falhou`, '', e.message, '', 'Nenhum dado foi alterado.'], { total_new: 0, new_count: 0, image_count: 0 });
    process.exit(1);
  }

  // 2) Brutos.
  const primeiraVez = !existsSync(join(DATA, 'tournaments'));
  const novos = saveTournaments(rawTournaments, join(DATA, 'tournaments'));
  saveCards(rawCards, join(DATA, 'cards.json'));
  const tournaments = loadTournaments(join(DATA, 'tournaments'));
  const cards = loadCards(join(DATA, 'cards.json'));

  // 3) Base e estatísticas (só quando há novidade, para não gerar commits vazios).
  const statsFile = join(DATA, 'stats', `${config.format}.json`);
  if (novos.length || !existsSync(join(DATA, 'meta.sqlite')) || !existsSync(statsFile) || process.env.FORCE_REBUILD) {
    buildDatabase(tournaments, cards, join(DATA, 'meta.sqlite'));
    writeStats(tournaments, cards);
  }

  // 4) Imagens dos torneios novos do formato acompanhado.
  const selecionados = selectForImages(novos, tournaments, config);
  const byCode = Object.fromEntries(cards.map((c) => [c.card_code, c]));
  const novidades = [];
  if (selecionados.length && !process.env.SKIP_IMAGES) {
    const { launchBrowser, renderTournamentImages } = await import('./images/render.mjs');
    const browser = await launchBrowser();
    try {
      for (const t of selecionados) {
        const images = await renderTournamentImages(browser, t, byCode, join(OUT, 'images'));
        novidades.push({ id: t.id, name: t.tournament_name, date: t.start_date, format: t.format, images: images.map((p) => p.replace(ROOT, '')) });
      }
    } finally {
      await browser.close();
    }
  } else {
    for (const t of selecionados) novidades.push({ id: t.id, name: t.tournament_name, date: t.start_date, format: t.format, images: [] });
  }
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, 'new.json'), JSON.stringify(novidades, null, 2) + '\n');

  const imageCount = novidades.reduce((s, n) => s + n.images.length, 0);
  report(
    [
      `## ✅ Sincronização concluída${primeiraVez ? ' (primeira importação)' : ''}`,
      '',
      `- Torneios no site: ${rawTournaments.length} · guardados: ${tournaments.length}`,
      `- Torneios novos: ${novos.length}`,
      `- Com imagens (${config.format}, últimos ${config.imageMaxAgeDays} dias): ${novidades.length} → ${imageCount} imagens`,
      ...novidades.map((n) => `  - ${n.date} · ${n.name}`),
    ],
    { total_new: novos.length, new_count: novidades.length, image_count: imageCount },
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

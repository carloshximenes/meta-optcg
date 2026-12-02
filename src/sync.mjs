// Ponto de entrada: `npm run sync`.
// Para cada edição informada na variável FORMAT (obrigatória; ex.: "OP18" ou "OP17,OP18"):
// coleta → guarda os brutos da edição → reconstrói base e estatísticas → gera imagens dos torneios novos.
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchJson, TOURNAMENTS_URL, CARDS_URL } from './fetch.mjs';
import { saveTournaments, loadTournaments, saveCards, loadCards, matchesFormat } from './store.mjs';
import { buildDatabase } from './db.mjs';
import { leaderStats, consensusList } from './stats.mjs';
import { selectForImages } from './images/select.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATA = process.env.DATA_DIR || join(ROOT, 'data');
const OUT = process.env.OUT_DIR || join(ROOT, 'out');
const config = JSON.parse(readFileSync(join(ROOT, 'config.json'), 'utf8'));

/** Edições a processar, vindas de FORMAT (ex.: "OP18" ou "OP17,OP18"). Não há padrão. */
function formatsToRun() {
  const list = (process.env.FORMAT ?? '').split(',').map((f) => f.trim().toUpperCase()).filter(Boolean);
  return [...new Set(list)];
}

async function load(name, url) {
  // MOCK_DIR=test/fixtures permite rodar sem internet (lê <name>.json do diretório).
  if (process.env.MOCK_DIR) return JSON.parse(readFileSync(join(ROOT, process.env.MOCK_DIR, `${name}.json`), 'utf8'));
  return fetchJson(url);
}

/** Remove a estrutura antiga, em que todas as edições ficavam misturadas em data/. */
function removeLegacyLayout() {
  for (const p of ['tournaments', 'meta.sqlite', 'stats']) rmSync(join(DATA, p), { recursive: true, force: true });
}

function writeStats(format, tournaments, cards, file) {
  const names = Object.fromEntries(cards.map((c) => [c.card_code, c.name]));
  const opts = { format, minCoverage: config.minCoverage };
  const leaders = leaderStats(tournaments, opts).map((r) => ({ ...r, name: names[r.leader] ?? r.leader }));
  const consensus = {};
  for (const r of leaders.filter((l) => l.topCut > 0)) {
    const c = consensusList(tournaments, { format, leader: r.leader });
    consensus[r.leader] = { decks: c.decks, cards: c.cards.map((x) => ({ ...x, name: names[x.code] ?? x.code })) };
  }
  const validos = tournaments.filter((t) => t.event_type !== 'Total Leader Data');
  const stats = {
    format,
    minCoverage: config.minCoverage,
    tournaments: validos.length,
    lastTournamentDate: validos.map((t) => t.start_date).sort().at(-1) ?? null,
    leaders,
    consensus,
  };
  writeFileSync(file, JSON.stringify(stats, null, 1) + '\n');
}

function report(lines, outputs) {
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
  }
}

async function main() {
  const formats = formatsToRun();
  if (!formats.length) {
    report(
      [
        '## ❌ Informe a edição',
        '',
        'Nenhuma edição foi informada, então nada foi coletado nem alterado.',
        '',
        '- **Execuções automáticas:** crie a variável `EDICAO` (ex.: `OP18`) em Settings → Secrets and variables → Actions → aba Variables.',
        '- **Execução manual:** preencha o campo **Edição** em Run workflow.',
      ],
      { total_new: 0, new_count: 0, image_count: 0, formats: '' },
    );
    process.exit(1);
  }

  // 1) Coleta. Se falhar, sai aqui sem tocar em nenhum dado.
  let rawTournaments, rawCards;
  try {
    [rawTournaments, rawCards] = await Promise.all([load('tournaments', TOURNAMENTS_URL), load('cards', CARDS_URL)]);
    if (!Array.isArray(rawTournaments) || !rawTournaments.length) throw new Error('lista de torneios vazia ou inválida');
    if (!Array.isArray(rawCards) || !rawCards.length) throw new Error('lista de cartas vazia ou inválida');
  } catch (e) {
    report([`## ❌ Coleta falhou`, '', e.message, '', 'Nenhum dado foi alterado.'], { total_new: 0, new_count: 0, image_count: 0, formats: formats.join(',') });
    process.exit(1);
  }

  removeLegacyLayout();
  saveCards(rawCards, join(DATA, 'cards.json'));
  const cards = loadCards(join(DATA, 'cards.json'));
  const byCode = Object.fromEntries(cards.map((c) => [c.card_code, c]));

  const lines = [];
  const novidades = [];
  let totalNovos = 0;
  let browser = null;

  try {
    for (const format of formats) {
      const dir = join(DATA, format);
      const daEdicao = rawTournaments.filter((t) => matchesFormat(t, format));
      const primeiraVez = !existsSync(join(dir, 'tournaments'));

      // 2) Brutos da edição.
      const novos = saveTournaments(daEdicao, join(dir, 'tournaments'));
      totalNovos += novos.length;
      const tournaments = loadTournaments(join(dir, 'tournaments'));

      // 3) Base e estatísticas (só quando há novidade, para não gerar commits vazios).
      const dbFile = join(dir, 'meta.sqlite');
      const statsFile = join(dir, 'stats.json');
      if (tournaments.length && (novos.length || !existsSync(dbFile) || !existsSync(statsFile) || process.env.FORCE_REBUILD)) {
        buildDatabase(tournaments, cards, dbFile);
        writeStats(format, tournaments, cards, statsFile);
      }

      // 4) Imagens dos torneios novos e recentes.
      const selecionados = selectForImages(novos, tournaments, { format, imageMaxAgeDays: config.imageMaxAgeDays });
      for (const t of selecionados) {
        let images = [];
        if (!process.env.SKIP_IMAGES) {
          const { launchBrowser, renderTournamentImages } = await import('./images/render.mjs');
          browser ??= await launchBrowser();
          images = (await renderTournamentImages(browser, t, byCode, join(OUT, 'images', format))).map((p) => p.replace(OUT, 'out'));
        }
        novidades.push({ id: t.id, name: t.tournament_name, date: t.start_date, format, images });
      }

      lines.push(
        `### ${format}${primeiraVez ? ' (primeira importação)' : ''}`,
        '',
        daEdicao.length ? `- Torneios no site: ${daEdicao.length} · guardados: ${tournaments.length}` : `- ⚠️ Nenhum torneio com format = "${format}" no site. Confira o nome da edição.`,
        `- Torneios novos: ${novos.length}`,
        `- Com imagens (últimos ${config.imageMaxAgeDays} dias): ${selecionados.length}`,
        ...selecionados.map((t) => `  - ${t.start_date} · ${t.tournament_name}`),
        '',
      );
    }
  } finally {
    if (browser) await browser.close();
  }

  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, 'new.json'), JSON.stringify(novidades, null, 2) + '\n');
  const imageCount = novidades.reduce((s, n) => s + n.images.length, 0);
  report(
    [`## ✅ Sincronização concluída`, '', ...lines, `**Imagens geradas:** ${imageCount}`],
    { total_new: totalNovos, new_count: novidades.length, image_count: imageCount, formats: formats.join(',') },
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

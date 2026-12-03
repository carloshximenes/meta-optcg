import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../site/node_modules/vite/dist/node/index.js';
import React from '../site/node_modules/react/index.js';
import { renderToStaticMarkup } from '../site/node_modules/react-dom/server.node.js';
import { readFileSync } from 'node:fs';

let server, pages, ui, oplay;
before(async () => {
  server = await createServer({ configFile: 'site/vite.config.js', root: 'site', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
  pages = await server.ssrLoadModule('/src/pages.jsx');
  ui = await server.ssrLoadModule('/src/ui.jsx');
  oplay = await server.ssrLoadModule('/src/oplay.jsx');
  globalThis.window = { location: { hash: '' } };
  globalThis.localStorage = { getItem: () => '["OP01-001"]' };
});
after(async () => { await server?.close(); delete globalThis.window; delete globalThis.localStorage; });

const cards = {
  'OP01-001': { name: 'Luffy', colors: ['Red', 'Green'], image: 'original.webp' },
  'EB06-001': { name: 'Novo', colors: ['Blue'], image: 'novo.webp' },
};
const leaders = [
  { leader: 'OP01-001', name: 'Luffy', topCut: 2, top8: 2, wins: 1, participations: 11 },
  { leader: 'EB06-001', name: 'Novo', topCut: 1, top8: 1, wins: 0, participations: 70 },
  { leader: 'UNKNOWN', topCut: 5, top8: 5, wins: 1, participations: 0 },
];
const tournament = {
  id: 'a', name: 'Teste', eventType: 'Large Official Event', date: '2026-01-01', players: 81,
  results: [{ leader: 'OP01-001', placement: 1, deck: [] }, { leader: 'OP01-001', placement: 2, deck: [] }, { leader: 'EB06-001', placement: 3, deck: [] }],
  breakdown: [{ leader: 'OP01-001', count: 11 }, { leader: 'EB06-001', count: 70 }],
};
const data = { stats: { leaders, format: 'OP18', consensus: {} }, tournaments: [tournament], lastDate: '2026-01-01' };
const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));

test('OPlay começa na tier list com abas acessíveis e sem dados JSON na interface', () => {
  assert.equal(typeof pages.Oplay, 'function');
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  const html = render(pages.Oplay, { snapshot, cards: { 'OP09-042': { colors: ['Blue'] } } });
  assert.match(html, /OPlayTCG/);
  assert.match(html, /Top 20%/i);
  assert.match(html, /role="tablist"/);
  assert.match(html, /role="tab"[^>]*aria-selected="true"[^>]*>Tier list/);
  assert.match(html, /role="tab"[^>]*aria-selected="false"[^>]*>Por líder/);
  assert.match(html, /role="tab"[^>]*aria-selected="false"[^>]*>Confrontos/);
  assert.match(html, /role="tabpanel"/);
  assert.match(html, /id="oplay-panel-lider"[^>]*hidden/);
  assert.match(html, /id="oplay-panel-confrontos"[^>]*hidden/);
  assert.match(html, /Buggy/);
  assert.match(html, /OP09-042/);
  assert.match(html, /images\/leaders\/squares\/OP09-042\.webp/);
  assert.match(html, /background:#5aa6f2/);
  assert.match(html, /60%/);
  assert.doesNotMatch(html, /Baixar dados completos|Dados completos do líder|data\/oplay\.json/);
});

test('OPlay mostra imagens, cores e contagem correta dos confrontos por líder', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  assert.equal(typeof oplay.OplayLeaderPanel, 'function');
  const html = render(oplay.OplayLeaderPanel, {
    snapshot, cards: { 'OP09-042': { colors: ['Blue'] }, 'OP18-060': { colors: ['Purple'] } },
    leader: snapshot.slice.leaders[0], selected: 'OP09-042', setSelected: () => {},
  });
  assert.match(html, /Confrontos do líder \(2\)/);
  assert.match(html, /aria-label="Resumo de Buggy"/);
  assert.match(html, /aria-label="Confrontos em destaque de Buggy"/);
  assert.match(html, /<img[^>]+OP09-042[^>]+alt="Buggy"/);
  assert.match(html, /<img[^>]+P-122\.webp[^>]+alt="Ace &amp; Sabo &amp; Luffy"/);
  const matchups = html.match(/Confrontos do líder \(2\)[\s\S]*?<\/details>/)?.[0];
  assert.ok(matchups);
  assert.match(matchups, /Espelho<\/td><td[^>]*>2<\/td>/);
  assert.match(matchups, /P-122\.webp/);
  assert.match(matchups, /background:#ef5a55/);
  assert.match(html, /Mão inicial/);
  assert.match(html, /Decks populares/);
  assert.match(html, /Curva mais comum/);
  assert.doesNotMatch(html, /Dados completos do líder|JSON/);
});

test('OPlay usa verde e vermelho nas faixas de vitória e preserva valores neutros', () => {
  assert.equal(typeof oplay.rateTone, 'function');
  assert.equal(oplay.rateTone(52.1), 'positive');
  assert.equal(oplay.rateTone(52), 'neutral');
  assert.equal(oplay.rateTone(48), 'neutral');
  assert.equal(oplay.rateTone(47.9), 'negative');
  assert.equal(oplay.rateTone(null), 'neutral');
  assert.equal(oplay.rateTone(54, true), 'positive');
  assert.equal(oplay.rateTone(53, true), 'neutral');
  assert.equal(oplay.rateTone(47, true), 'neutral');
  assert.equal(oplay.rateTone(46, true), 'negative');
});

test('matriz OPlay identifica líderes nas linhas e colunas e destaca os resultados', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  assert.equal(typeof oplay.OplayMatchupsPanel, 'function');
  const html = render(oplay.OplayMatchupsPanel, {
    snapshot, cards: { 'OP09-042': { colors: ['Blue'] }, 'OP18-060': { colors: ['Purple'] } },
  });
  assert.match(html, /scope="col"[^>]*>[\s\S]*?OP09-042/);
  assert.match(html, /scope="row"[^>]*>[\s\S]*?OP18-060/);
  assert.match(html, /images\/leaders\/squares\/OP09-042\.webp/);
  assert.match(html, /background:#5aa6f2/);
  assert.match(html, /background:#aa7bfe/);
  assert.match(html, /bg-green-900\/35/);
  assert.match(html, /bg-red-900\/35/);
  assert.match(html, /Mais jogados/);
  assert.match(html, /Melhor taxa de vitória/);
});

test('OPlay identifica quando o formato do retrato difere da edição selecionada', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  const html = render(pages.Oplay, { snapshot, cards: {}, edition: 'OP17' });
  assert.match(html, /edição selecionada é OP17/i);
  assert.match(html, /retrato é de OP18/i);
});

test('Ranked mostra o levantamento mais recente e preserva a matriz por linha', () => {
  assert.equal(typeof pages.Ranked, 'function');
  const snapshot = JSON.parse(readFileSync('data/ranked/OP18/2026-11-26.json', 'utf8'));
  const old = { ...snapshot, date: '2026-11-20' };
  const html = render(pages.Ranked, { snapshots: [old, snapshot], cards: { 'OP17-039': { name: 'Rocks.D.Xebec', colors: ['Blue'] }, 'OP18-060': { name: 'Saint Gunko', colors: ['Purple'] } } });
  assert.match(html, /OP18 - 26\/11\/2026/);
  assert.match(html, /OP18 - 20\/11\/2026/);
  assert.match(html, /Rocks\.D\.Xebec/);
  assert.match(html, /12\.868/);
  assert.match(html, /53,4%/);
  assert.match(html, /56,7%/);
  assert.match(html, /taxa de vitória do líder da linha/i);
  assert.ok(html.indexOf('>WR</th>') < html.indexOf('>Partidas</th>'));
  assert.match(html, /scope="row"/);
  assert.match(html, /scope="col"/);
  assert.match(html, /aria-label="Matriz de confrontos Ranked"[^>]*class="relative /);
  assert.match(html, /aria-label="Tabela do ranking Ranked"[^>]*class="relative /);
});

test('Ranked informa quando não há levantamentos', () => {
  assert.equal(typeof pages.Ranked, 'function');
  assert.match(render(pages.Ranked, { snapshots: [], cards: {} }), /nenhum levantamento/i);
});

test('ranking Ranked mostra as cores de cada líder junto ao nome', () => {
  const snapshot = JSON.parse(readFileSync('data/ranked/OP18/2026-11-26.json', 'utf8'));
  const html = render(pages.Ranked, { snapshots: [snapshot], cards: {
    'OP17-039': { name: 'Rocks.D.Xebec', colors: ['Blue'] },
    'OP18-060': { name: 'Saint Gunko', colors: ['Purple', 'Black'] },
  } });
  const table = html.match(/<table[^>]*><caption[^>]*>Ranking de líderes do simulador[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const singleColor = table.match(/<tr>(?:(?!<\/tr>)[\s\S])*?Rocks\.D\.Xebec[\s\S]*?<\/tr>/)?.[0];
  const twoColors = table.match(/<tr>(?:(?!<\/tr>)[\s\S])*?Saint Gunko[\s\S]*?<\/tr>/)?.[0];
  assert.match(singleColor, /background:#5aa6f2/);
  assert.match(twoColors, /background:#aa7bfe/);
  assert.match(twoColors, /ring-white\/60[^"]*" style="background:#000000/);
});

test('indicadores e gráficos de cartas pretas usam preto com contorno visível', () => {
  const blackCards = { BLACK: { colors: ['Black'], cost: 1 } };
  const dot = render(ui.ColorDots, { code: 'BLACK', cards: blackCards });
  assert.match(dot, /ring-white\/60[^"]*" style="background:#000000/);

  const meter = render(ui.LeaderMeter, { value: 1, colors: ['#000000'] });
  assert.match(meter, /ring-white\/60[^"]*" style="[^"]*background:#000000/);

  const stats = render(ui.DeckStats, { deck: [{ code: 'BLACK', qty: 1 }], cards: blackCards });
  assert.match(stats, /ring-white\/60[^"]*" style="[^"]*background:#000000/);
});

test('matriz Ranked identifica líderes por imagens nas linhas e colunas sem perder os nomes acessíveis', () => {
  const snapshot = JSON.parse(readFileSync('data/ranked/OP18/2026-11-26.json', 'utf8'));
  const html = render(pages.Ranked, { snapshots: [snapshot], cards: { 'OP18-060': { name: 'Saint Gunko', colors: ['Purple'] } } });
  const matrix = html.match(/<table[^>]*><caption[^>]*>Taxa de vitória dos líderes das linhas[\s\S]*?<\/table>/)?.[0];
  assert.ok(matrix);
  const column = matrix.match(/<th[^>]*scope="col"[^>]*title="Saint Gunko OP18-060"[\s\S]*?<\/th>/)?.[0];
  const row = matrix.match(/<th[^>]*scope="row"[^>]*title="Saint Gunko OP18-060"[\s\S]*?<\/th>/)?.[0];
  for (const header of [column, row]) {
    assert.ok(header);
    assert.match(header, /<img[^>]*\/images\/leaders\/squares\/OP18-060\.webp[^>]*h-12 w-12/);
    assert.match(header, /aria-hidden="true"[^>]*>OP18-060<\/span>/);
    assert.match(header, /<span class="sr-only">Saint Gunko OP18-060<\/span>/);
  }
  assert.match(matrix, /<table class="[^"]*\bw-full\b/);
  assert.match(matrix, /56,7%/);
  const columnHeaders = [...matrix.matchAll(/<th[^>]*scope="col"[^>]*>/g)].map((match) => match[0]);
  const matchupCells = [...matrix.matchAll(/<td[^>]*>/g)].map((match) => match[0]);
  for (const cell of [...columnHeaders, ...matchupCells]) {
    assert.match(cell, /class="[^"]*\bborder-r\b/);
  }
});

test('matriz Ranked alinha líderes e calcula apenas confrontos inversos disponíveis', () => {
  const snapshot = {
    format: 'OP18', date: '2026-11-26', source: 'Teste', ranking: [],
    matchups: {
      columns: ['B', 'A', 'D'],
      rows: [
        { leader: 'A', winRates: [32, 33, 0] },
        { leader: 'B', winRates: [50, 67.9, null] },
        { leader: 'C', winRates: [80, 60, null] },
      ],
    },
  };
  const html = render(pages.Ranked, { snapshots: [snapshot], cards: {} });
  const matrix = html.match(/<table[^>]*><caption[^>]*>Taxa de vitória dos líderes das linhas[\s\S]*?<\/table>/)?.[0];
  assert.ok(matrix);
  const head = matrix.match(/<thead>([\s\S]*?)<\/thead>/)[1];
  const body = matrix.match(/<tbody>([\s\S]*?)<\/tbody>/)[1];
  const columns = [...head.matchAll(/<th[^>]*title="[^"]+ ([^"]+)"/g)].map((m) => m[1]);
  const rows = [...body.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
  const rowCodes = rows.map((row) => row.match(/<th[^>]*title="[^"]+ ([^"]+)"/)[1]);
  assert.deepEqual(columns, ['B', 'A', 'D', 'C']);
  assert.deepEqual(rowCodes, columns);
  const cells = (row) => [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
  assert.match(cells(rows[0])[1], /^67,9%/); // valor informado prevalece sobre o inverso
  assert.match(cells(rows[1])[3], /^40,0%/); // C contra A = 60%
  assert.match(cells(rows[2])[1], /^100,0%/); // A contra D = 0%
  assert.match(cells(rows[2])[1], /calculado a partir do confronto inverso/i);
  for (const [index, row] of rows.entries()) {
    assert.equal(cells(row)[index], '50,0%');
  }
  assert.match(cells(rows[2])[0], /aria-label="Sem dados"[^>]*>\?<\/span>/);
  const legend = html.match(/<aside[^>]*aria-label="Legenda dos confrontos"[\s\S]*?<\/aside>/)?.[0];
  assert.ok(legend);
  assert.match(legend, /50%<\/[^>]+>[^<]*mesmo líder/i);
  assert.match(legend, /\?<\/[^>]+>[^<]*sem dados/i);
  assert.match(legend, /\*<\/[^>]+>[^<]*calculado a partir do confronto inverso/i);
  assert.match(html, /calculado a partir do confronto inverso/i);
});

test('ranking é uma lista ordenada com posições e links para cada líder', () => {
  const html = render(pages.Dashboard, { edition: 'OP18', cards, data });
  const ranking = html.match(/<ol aria-label="Ranking de líderes"[^>]*>[\s\S]*?<\/ol>/)?.[0];
  assert.ok(ranking);
  assert.equal((ranking.match(/<li>/g) ?? []).length, 3);
  assert.match(ranking, /href="#\/OP18\/lider\/OP01-001"/);
  assert.match(ranking, /width:25%/);
  assert.match(ranking, /<span class="sr-only">das vagas<\/span>/);
  assert.match(html, />Vagas \(%\)<\/span>/);
});

test('ranking e favoritos usam todas as vagas, não o primeiro colocado', () => {
  const html = render(pages.Dashboard, { edition: 'OP18', cards, data });
  assert.match(html, /width:25%/);
  assert.match(html, /width:12\.5%/);
  assert.match(html, /linear-gradient\(90deg, #ef5a55, #2fc47a\)/);
  assert.match(html, /width:13\.580246913580247%/);
});

test('ranking mantém código e estatísticas na segunda linha, perto da porcentagem', () => {
  const html = render(pages.Dashboard, { edition: 'OP18', cards, data });
  const row = html.match(/<a[^>]*href="#\/OP18\/lider\/OP01-001"[\s\S]*?<\/a>/)?.[0];
  assert.ok(row);
  assert.match(row, />Luffy<\/span><\/div><div[^>]*><span[^>]*>25%<\/span><span[^>]*>das vagas<\/span><\/div><\/div><div[^>]*><span[^>]*>OP01-001<\/span><span[^>]*>T8 /);
  assert.doesNotMatch(html, />OP01-001<\/span> · T8/);
});

test('barra do ranking fica abaixo da identificação e do valor', () => {
  const html = render(pages.Dashboard, { edition: 'OP18', cards, data });
  const row = html.match(/<a[^>]*href="#\/OP18\/lider\/OP01-001"[\s\S]*?<\/a>/)?.[0];
  assert.ok(row);
  assert.ok(row.indexOf('das vagas') < row.indexOf('width:25%'));
});

test('listagem mantém base total mesmo ao buscar ou favorecer líder', () => {
  window.location.hash = '#/OP18/lideres?busca=Luffy';
  const html = render(pages.Leaders, { edition: 'OP18', cards, data });
  assert.match(html, /width:25%/);
  window.location.hash = '#/OP18/lideres?ordem=conversion&busca=Luffy';
  const converted = { ...data, stats: { ...data.stats, leaders: leaders.map((l) => ({ ...l, conversion: l.leader === 'OP01-001' ? 0.125 : 0.5 })) } };
  assert.match(render(pages.Leaders, { edition: 'OP18', cards, data: converted }), /width:12\.5%/);
  window.location.hash = '#/OP18/lideres?ordem=participations&busca=Luffy';
  assert.match(render(pages.Leaders, { edition: 'OP18', cards, data }), /width:13\.580246913580247%/);
  window.location.hash = '';
});

test('tabela de líderes também usa a miniatura local e o código abaixo do nome', () => {
  const html = render(pages.Leaders, { edition: 'OP18', cards, data });
  const table = html.match(/<table[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  assert.match(table, /\/images\/leaders\/squares\/OP01-001\.webp/);
  assert.match(table, />Luffy<\/span><\/span><span[^>]*>OP01-001<\/span>/);
});

test('filtro oficial e torneio usam suas próprias bases completas', () => {
  window.location.hash = '#/OP18?eventos=oficiais';
  const dashboard = render(pages.Dashboard, { edition: 'OP18', cards, data });
  assert.match(dashboard, /width:66\.66666666666666%/);
  assert.match(dashboard, /width:33\.33333333333333%/);
  window.location.hash = '';
  const html = render(pages.Tournament, { edition: 'OP18', cards, data, id: 'a' });
  assert.match(html, /width:66\.66666666666666%/);
  assert.match(html, /width:13\.580246913580247%/);
});

test('medidor de líder não inventa largura mínima e limita valores', () => {
  assert.match(render(ui.LeaderMeter, { value: 1, max: 1000 }), /width:0\.1%/);
  assert.match(render(ui.LeaderMeter, { value: 3, max: 2 }), /width:100%/);
  assert.doesNotMatch(render(ui.LeaderMeter, { value: -1, max: 2 }), /width:/);
  assert.doesNotMatch(render(ui.LeaderMeter, { value: 1, max: 0 }), /width:/);
});

test('miniaturas de gráficos usam arquivos existentes, Egman e depois fallback', () => {
  const html = render(pages.Dashboard, { edition: 'OP18', cards, data });
  assert.match(html, /\/images\/leaders\/squares\/OP01-001\.webp/);
  assert.match(html, /https:\/\/img\.egmanevents\.com\/optcg\/novo\.webp/);
  assert.doesNotMatch(html, /\/images\/leaders\/squares\/EB06-001\.webp/);
  assert.equal(ui.nextLeaderImage('local'), 'card');
  assert.equal(ui.nextLeaderImage('card'), 'fallback');
  const first = ui.LeaderThumb({ code: 'OP01-001', cards });
  const second = ui.LeaderThumb({ code: 'EB06-001', cards });
  const updated = ui.LeaderThumb({ code: 'OP01-001', cards: { ...cards, 'OP01-001': { ...cards['OP01-001'], image: 'nova.webp' } } });
  assert.notEqual(first.key, second.key);
  assert.notEqual(first.key, updated.key);
});

test('miniaturas locais respeitam a base de implantação', async () => {
  process.env.SITE_BASE = '/projeto/';
  const other = await createServer({ configFile: 'site/vite.config.js', root: 'site', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
  try {
    const components = await other.ssrLoadModule('/src/ui.jsx');
    assert.match(render(components.LeaderThumb, { code: 'OP01-001', cards }), /\/projeto\/images\/leaders\/squares\/OP01-001\.webp/);
  } finally {
    await other.close();
    delete process.env.SITE_BASE;
  }
});

test('miniaturas fora dos gráficos usam a imagem local e preservam tamanho e fallback anterior', () => {
  const local = render(ui.LeaderThumb, { code: 'OP01-001', cards, size: 'h-7 w-7' });
  const missing = render(ui.LeaderThumb, { code: 'EB06-001', cards, size: 'h-10 w-10' });
  assert.match(local, /\/images\/leaders\/squares\/OP01-001\.webp/);
  assert.match(local, /h-7 w-7/);
  assert.match(missing, /https:\/\/img\.egmanevents\.com\/optcg\/novo\.webp/);
  assert.match(missing, /h-10 w-10/);
  const first = ui.LeaderThumb({ code: 'OP01-001', cards });
  const second = ui.LeaderThumb({ code: 'EB06-001', cards });
  const updated = ui.LeaderThumb({ code: 'OP01-001', cards: { ...cards, 'OP01-001': { ...cards['OP01-001'], image: 'nova.webp' } } });
  assert.notEqual(first.key, second.key);
  assert.notEqual(first.key, updated.key);
});

test('vencedores e resultados usam miniaturas, mas o detalhe do líder mantém a carta completa', () => {
  const tournaments = render(pages.Tournaments, { edition: 'OP18', cards, data });
  const results = render(pages.Tournament, { edition: 'OP18', cards, data, id: 'a' });
  const detail = render(pages.Leader, { edition: 'OP18', cards, data, code: 'OP01-001' });
  assert.match(tournaments, /\/images\/leaders\/squares\/OP01-001\.webp[^>]*class="h-7 w-7/);
  assert.match(results, /\/images\/leaders\/squares\/OP01-001\.webp[^>]*class="h-10 w-10/);
  assert.match(detail, /https:\/\/img\.egmanevents\.com\/optcg\/original\.webp/);
});

test('curva de custo continua proporcional ao maior valor e mantém mínimo visual', () => {
  const deckCards = {
    A: { category: 'Character', cost: 0, colors: ['Red'] },
    B: { category: 'Character', cost: 1, colors: ['Red'] },
  };
  const html = render(ui.DeckStats, { deck: [{ code: 'A', qty: 100 }, { code: 'B', qty: 1 }], cards: deckCards });
  assert.match(html, /height:60px/);
  assert.match(html, /height:5px/);
});

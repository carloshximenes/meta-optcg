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

test('tier list separa as taxas de suas margens e quantidades de partidas', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  snapshot.tier[1].cells.splice(5, 3, '53.4%±0.3', '59.5%50,604', '46.2%42,265');
  const html = render(pages.Oplay, { snapshot, cards: {} });
  assert.match(html, /53\.4%<\/span>\s*<span[^>]*text-ink[^>]*>±0\.3<\/span>/);
  assert.match(html, /59\.5%<\/span>\s*<span[^>]*block[^>]*text-ink[^>]*>50,604<\/span>/);
  assert.match(html, /46\.2%<\/span>\s*<span[^>]*block[^>]*text-ink[^>]*>42,265<\/span>/);
  assert.match(html, /type="search"/);
  assert.doesNotMatch(html, /Classificação e valores apresentados pelo OPlay/);
});

test('busca da tier list filtra nome e código sem deixar grupos vazios', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  const rows = [
    snapshot.tier[0],
    { cells: ['Favored'], images: [] }, snapshot.tier[1],
    { cells: ['Even'], images: [] }, snapshot.tier[2],
  ];
  const names = { 'OP09-042': 'Búggy', 'OP18-060': 'Saint Gunko' };
  const search = (value) => oplay.filterTierRows(rows, value, (code) => names[code]);
  assert.deepEqual(search('buggy').map((row) => row.cells[0]), ['Favored', '1']);
  assert.deepEqual(search('op18').map((row) => row.cells[0]), ['Even', '2']);
  assert.deepEqual(search('nada'), []);
  assert.equal(search(' ').length, 4);
});

test('OPlay mostra seletor detalhado e confrontos compactos por líder', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  assert.equal(typeof oplay.OplayLeaderPanel, 'function');
  const html = render(oplay.OplayLeaderPanel, {
    snapshot, cards: { 'OP09-042': { colors: ['Blue'] }, 'OP18-060': { colors: ['Purple'] } },
    leader: snapshot.slice.leaders[0], selected: 'OP09-042', setSelected: () => {},
  });
  assert.match(html, /Escolha um líder/);
  assert.match(html, /OP09-042 · 10 partidas · 2 jogadores/);
  assert.match(html, /OP18-060 · 5 partidas · 1 jogador/);
  assert.match(html, /aria-label="Resumo de Buggy"/);
  assert.match(html, /aria-label="Confrontos de Buggy"/);
  assert.match(html, /Filtrar confrontos/);
  const chips = html.match(/aria-label="Filtrar confrontos"[\s\S]*?<\/div>/)?.[0];
  assert.ok(chips);
  assert.doesNotMatch(chips, /Todos/);
  assert.match(chips, /Favoráveis<\/span><span[^>]*>\d+<\/span>/);
  assert.match(chips, /text-meta/);
  assert.match(chips, /aria-pressed="false"/);
  assert.match(html, /<summary[\s\S]*?squares\/OP09-042\.webp[\s\S]*?<\/summary>/);
  assert.doesNotMatch(html, /aspect-\[5\/7\]/);
  const beforeSummary = html.slice(html.indexOf('</details>'), html.indexOf('aria-label="Resumo de Buggy"'));
  assert.doesNotMatch(beforeSummary, /OP09-042/);
  const matchups = html.match(/<table[^>]*><caption[^>]*>Confrontos de Buggy[\s\S]*?<\/table>/)?.[0];
  assert.ok(matchups);
  assert.match(matchups, /Buggy/);
  assert.doesNotMatch(matchups, /Espelho|Mirror/);
  assert.match(matchups, /50%<\/td>/);
  assert.match(matchups, />2<\/td>/);
  assert.match(matchups, /P-122\.webp/);
  assert.match(matchups, /background:#ef5a55/);
  assert.match(matchups, /Turnos/);
  assert.match(html, /Mão inicial/);
  assert.match(html, /Decks populares/);
  assert.match(html, /Curva mais comum/);
  assert.doesNotMatch(html, /Dados completos do líder|JSON/);
});

test('filtros de confrontos usam a taxa geral e preservam partidas sem taxa apenas em todos', () => {
  const rows = [
    { o: 'fav', w: 53, g: 100 }, { o: 'even', w: 52, g: 100 },
    { o: 'unfav', w: 47, g: 100 }, { o: 'unknown', w: 0, g: 0 },
  ];
  assert.deepEqual(oplay.filterMatchups(rows, 'all'), rows);
  assert.deepEqual(oplay.filterMatchups(rows, 'positive').map((item) => item.o), ['fav']);
  assert.deepEqual(oplay.filterMatchups(rows, 'neutral').map((item) => item.o), ['even']);
  assert.deepEqual(oplay.filterMatchups(rows, 'negative').map((item) => item.o), ['unfav']);
});

test('confrontos mostram somente os 20 primeiros até expandir', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  snapshot.slice.leaders[0].m = Array.from({ length: 23 }, (_, i) => ({
    o: `OP99-${String(i).padStart(3, '0')}`, g: 10, w: 6, gf: 5, wf: 3, tn: 12,
  }));
  const html = render(oplay.OplayLeaderPanel, {
    snapshot, cards: {}, leader: snapshot.slice.leaders[0], selected: 'OP09-042', setSelected: () => {},
  });
  assert.match(html, /OP99-019/);
  assert.doesNotMatch(html, /OP99-020/);
  assert.match(html, /Exibir todos/);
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

test('matriz OPlay segue as células do OPlay com miniatura, código e 50% no espelho', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  snapshot.matrix = [
    ['Opponent\nPlayer', 'OP09-042', 'OP18-060', 'vs top 2'],
    ['OP09-042', 'Mirror\n1st\n65%\n2nd\n35%\n5,568', '63%\n1st\n69%\n2nd\n56%\n10,417', '52%\n62,739'],
    ['OP18-060', '37%\n1st\n44%\n2nd\n31%\n10,417', '51%\n1st\n50%\n2nd\n52%\n15', ''],
  ];
  snapshot.slice.leaders[0].m = [{ o: 'OP09-042', g: 20, w: 10 }, { o: 'OP18-060', g: 100, w: 63 }];
  snapshot.slice.leaders[1].m = [{ o: 'OP09-042', g: 100, w: 37 }];
  const html = render(oplay.OplayMatchupsPanel, {
    snapshot, cards: { 'OP09-042': { name: 'Buggy', colors: ['Blue'] }, 'OP18-060': { name: 'Gunko', colors: ['Purple'] } },
  });
  const head = html.match(/<th scope="col"[^>]*>(?:(?!<\/th>)[\s\S])*OP09-042\.webp[\s\S]*?<\/th>/)?.[0];
  assert.ok(head);
  assert.match(head, /images\/leaders\/squares\/OP09-042\.webp/);
  assert.match(head, /aria-hidden="true"[^>]*>OP09-042<\/span>/);
  assert.match(head, /sr-only">Buggy OP09-042/);
  assert.doesNotMatch(html, /background:#5aa6f2/, 'sem bolinhas de cor na matriz');
  assert.doesNotMatch(html, /Mirror|Espelho/);
  const mirror = html.match(/<td[^>]*repeating-linear-gradient[\s\S]*?<\/td>/)?.[0];
  assert.ok(mirror);
  assert.match(mirror, />50%</);
  assert.match(mirror, /65%[\s\S]*35%[\s\S]*5\.568/);
  assert.match(html, /aria-label="Buggy contra Saint Gunko: 63%, 1º 69%, 2º 56%, 10\.417 partidas"[^>]*color-mix\(in srgb, #34d399 24%/);
  assert.match(html, /aria-label="Saint Gunko contra Buggy: 37%[^"]*"[^>]*color-mix\(in srgb, #fb7185 24%/);
  assert.match(html, /aria-label="Saint Gunko contra Saint Gunko: 51%[^"]*15 partidas"[^>]*background-color:var\(--color-sheet-2\)/);
  assert.match(html, /Contra o top 2/);
  assert.match(html, /aria-label="Buggy contra o top 2: 52%, 62\.739 partidas"/);
  assert.match(html, /aria-label="Saint Gunko contra o top 2: 37%, 100 partidas"/);
  assert.doesNotMatch(html, /vs top 2\.webp/);
  assert.match(html, />Opp →</);
  assert.doesNotMatch(html, /Oponente →/);
  for (const sticky of html.match(/<th[^>]*class="[^"]*\bsticky\b[^"]*"/g)) {
    assert.match(sticky, /shadow-\[0_0_0_2px_var\(--color-sheet\),-8px_0_0_0_var\(--color-sheet\)\]/, 'coluna fixa cobre o espaço entre células');
    assert.doesNotMatch(sticky, /rounded/, 'coluna fixa sem cantos transparentes');
  }
  assert.match(html, /Como ler uma célula/);
  assert.match(html, /Escala de cores/);
  assert.match(html, /Células especiais/);
  assert.match(html, /Mais jogados/);
  assert.match(html, /Melhor taxa de vitória/);
});

test('layout usa a largura máxima do OPlay', () => {
  const app = readFileSync(new URL('../site/src/App.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /max-w-6xl/);
  assert.equal(app.match(/max-w-\[1452px\]/g)?.length, 3);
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

test('tier list do OPlay e ranking do Ranked usam a mesma tabela de líderes', () => {
  for (const file of ['oplay.jsx', 'ranked.jsx']) {
    const source = readFileSync(new URL(`../site/src/${file}`, import.meta.url), 'utf8');
    assert.match(source, /import \{[^}]*\bLeaderTable\b[^}]*\} from '\.\/leader-table\.jsx'/, file);
    assert.match(source, /<LeaderTable\b/, file);
  }
  const snapshot = JSON.parse(readFileSync('data/ranked/OP18/2026-11-26.json', 'utf8'));
  const html = render(pages.Ranked, { snapshots: [snapshot], cards: { 'OP17-039': { name: 'Rocks.D.Xebec', colors: ['Blue'] } } });
  const table = html.match(/<table[^>]*><caption[^>]*>Ranking de líderes do simulador[\s\S]*?<\/table>/)?.[0];
  assert.ok(table);
  const head = table.match(/<thead>[\s\S]*?<\/thead>/)[0];
  assert.match(head, /class="whitespace-nowrap border-b border-line bg-sheet-2 px-3 py-2 text-label font-medium text-ink-2"/);
  const row = table.match(/<tr>(?:(?!<\/tr>)[\s\S])*?Rocks\.D\.Xebec[\s\S]*?<\/tr>/)[0];
  assert.match(row, /<td class="border-b border-line px-3 py-2[^"]*">1<\/td>/);
  assert.match(row, /h-10 w-10/);
  assert.match(row, /text-emerald-300[^>]*>53,4%/);
  assert.doesNotMatch(table, /text-accent|font-display|text-right/);
});

test('rankings compartilham uma coluna de posição com largura fixa', () => {
  const oplaySnapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  const rankedSnapshot = JSON.parse(readFileSync('data/ranked/OP18/2026-11-26.json', 'utf8'));
  const rankings = [
    render(pages.Oplay, { snapshot: oplaySnapshot, cards }),
    render(pages.Ranked, { snapshots: [rankedSnapshot], cards }),
    render(pages.Leaders, { edition: 'OP18', cards, data }),
  ];
  for (const html of rankings) {
    const table = html.match(/<table[^>]*>[\s\S]*?<\/table>/)?.[0];
    assert.ok(table);
    assert.match(table, /<colgroup><col class="w-\[76px\]"\/><\/colgroup>/);
    assert.match(table, /<span class="block min-w-\[52px\]">Pos\.<\/span>/);
  }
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
  assert.match(matrix, /<table class="[^"]*\bw-full\b[^"]*border-spacing-\[2px\]/);
  assert.match(matrix, />Opp →</);
  assert.match(matrix, /aria-label="Saint Gunko contra OP17-039: 56,7%"[^>]*color-mix\(in srgb, #34d399 13%/);
  assert.doesNotMatch(matrix, />1º</, 'Ranked não tem divisão de primeiro e segundo');
});

test('OPlay e Ranked usam o mesmo componente de matriz', () => {
  for (const file of ['oplay.jsx', 'ranked.jsx']) {
    const source = readFileSync(new URL(`../site/src/${file}`, import.meta.url), 'utf8');
    assert.match(source, /import \{[^}]*\bMatchupMatrix\b[^}]*\} from '\.\/matchup-matrix\.jsx'/, file);
    assert.match(source, /<MatchupMatrix\b/, file);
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
  const cells = (row) => [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  assert.match(cells(rows[0])[1], /^67,9%/); // valor informado prevalece sobre o inverso
  assert.match(cells(rows[1])[3], /^40,0%/); // C contra A = 60%
  assert.match(cells(rows[2])[1], /^100,0%/); // A contra D = 0%
  assert.match(matrix, /aria-label="D contra A: 100,0%, calculado a partir do confronto inverso"/);
  for (const [index, row] of rows.entries()) {
    assert.equal(cells(row)[index], '50,0%');
  }
  assert.equal(cells(rows[2])[0], '?');
  assert.match(matrix, /aria-label="D contra B: sem dados"/);
  const legend = html.match(/<aside[^>]*aria-label="Legenda da matriz"[\s\S]*?<\/aside>/)?.[0];
  assert.ok(legend);
  assert.match(legend, /Mesmo líder: 50%/);
  assert.match(legend, /\?<\/[^>]+>[^<]*sem dados/i);
  assert.match(legend, /\*<\/[^>]+>[^<]*calculado a partir do confronto inverso/i);
  assert.doesNotMatch(legend, /Menos de 20 partidas|Indo primeiro/);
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

test('tabela de líderes compartilha o layout dos rankings e preserva ordenação, links e favoritos', () => {
  const source = readFileSync(new URL('../site/src/pages.jsx', import.meta.url), 'utf8');
  assert.match(source, /import \{[^}]*\bLeaderTable\b[^}]*\} from '\.\/leader-table\.jsx'/);
  assert.match(source, /<LeaderTable\b/);
  const html = render(pages.Leaders, { edition: 'OP18', cards, data });
  const region = html.match(/<div role="region" aria-label="Tabela de líderes"[\s\S]*?<\/table>/)?.[0];
  assert.ok(region);
  assert.match(region, /w-full text-left text-data tabular-nums/);
  assert.match(region, /<th[^>]*aria-sort="descending"[^>]*><button[^>]*>[\s\S]*?Top cut/);
  assert.match(region, /href="#\/OP18\/lider\/OP01-001"/);
  assert.match(region, /aria-label="Favorito"/);
  assert.match(region, /<td class="border-b border-line px-3 py-2 text-data">2<\/td>/);
  assert.doesNotMatch(region, /font-display|text-right/);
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

test('cartas de deck permitem abrir ampliação pelo teclado ou toque', () => {
  const html = render(ui.CardTile, { code: 'OP01-001', cards, qty: 4 });
  assert.match(html, /<button[^>]*type="button"[^>]*aria-label="Ampliar carta Luffy[^"]*"[^>]*>[\s\S]*?<img[^>]*alt="Luffy"/);
  assert.match(html, />4<\/span>/);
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

test('tipografia usa as famílias abertas do OPlay e somente tokens nomeados de tamanho', () => {
  const css = readFileSync(new URL('../site/src/index.css', import.meta.url), 'utf8');
  assert.match(css, /--font-display:\s*"Display Digits",\s*"Hubot Sans Variable"/);
  assert.match(css, /--text-\*:\s*initial/);
  for (const token of ['micro', 'tiny', 'meta', 'label', 'data', 'ui', 'lead', 'input', 'rank', 'title', 'figure', 'display', 'hero']) {
    assert.match(css, new RegExp(`--text-${token}:`), `token text-${token}`);
  }
  assert.match(css, /font-stretch:\s*125%/);
  const main = readFileSync(new URL('../site/src/main.jsx', import.meta.url), 'utf8');
  assert.match(main, /@fontsource-variable\/hubot-sans/);
  for (const file of ['App.jsx', 'pages.jsx', 'oplay.jsx', 'ranked.jsx', 'ui.jsx']) {
    const source = readFileSync(new URL(`../site/src/${file}`, import.meta.url), 'utf8');
    const raw = source.match(/\btext-(?:xs|sm|base|lg|[2-9]?xl|\[[\d.]+(?:px|rem|em)\])(?![\w-])/g);
    assert.equal(raw, null, `${file} usa tamanhos fora da escala: ${raw}`);
  }
});

test('design system replica os componentes do OPlay com as cores do site', () => {
  const { ds } = ui;
  assert.match(ds.buttonOutline, /rounded-full/);
  assert.match(ds.buttonOutline, /border-accent/);
  assert.match(ds.buttonOutline, /text-meta/);
  assert.match(ds.buttonOutline, /hover:bg-accent/);
  assert.match(ds.segmented, /rounded-full border border-line p-0\.5/);
  assert.match(ds.segment(true), /bg-accent/);
  assert.match(ds.segment(false), /text-ink-2/);
  assert.doesNotMatch(ds.segment(false), /border/);
  assert.match(ds.tab(true), /rounded-t-box/);
  assert.match(ds.tab(true), /border-b-0/);
  assert.match(ds.tab(true), /bg-sheet/);
  assert.match(ds.tab(false), /border-transparent/);
  assert.match(ds.sectionTitle, /uppercase/);
  assert.match(ds.sectionTitle, /tracking-\[0\.08em\]/);
  assert.match(ds.sectionTitle, /text-label/);
  const css = readFileSync(new URL('../site/src/index.css', import.meta.url), 'utf8');
  assert.match(css, /--radius-box:\s*10px/);
  for (const file of ['App.jsx', 'pages.jsx', 'oplay.jsx', 'ranked.jsx', 'ui.jsx']) {
    const source = readFileSync(new URL(`../site/src/${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /rounded-xl/, `${file} usa raio fora do padrão`);
  }
});

test('painel por líder usa seções abertas com rótulo e botão de contorno do OPlay', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  snapshot.slice.leaders[0].m = Array.from({ length: 23 }, (_, i) => ({
    o: `OP99-${String(i).padStart(3, '0')}`, g: 10, w: 6, gf: 5, wf: 3, tn: 12,
  }));
  const html = render(oplay.OplayLeaderPanel, {
    snapshot, cards: {}, leader: snapshot.slice.leaders[0], selected: 'OP09-042', setSelected: () => {},
  });
  assert.equal(html.match(/<details/g)?.length, 1, 'somente o seletor de líder usa details');
  for (const title of ['Confrontos', 'Cartas nos decks', 'Mão inicial', 'Decks populares', 'Curva mais comum']) {
    assert.match(html, new RegExp(`<h3 class="[^"]*"><button type="button" aria-expanded="true" aria-controls="[^"]+" class="[^"]*uppercase[^"]*"><span[^>]*bg-accent[^>]*></span>${title}`), title);
  }
  const button = html.match(/<button[^>]*>Exibir todos \(23\)<\/button>/)?.[0];
  assert.ok(button);
  assert.match(button, /rounded-full border border-accent/);
});

test('seções do líder mostram as cartas com imagem no layout do OPlay', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  const key = 'fmt|top20|OP09-042';
  snapshot.decks[key] = {
    c: [{ c: 'OP09-056', g: 8, q: [[4, 7], [3, 1]] }],
    d: [{ w: 3, g: 5, u: 2, k: ['OP09-056', 'OP09-056', 'OP09-057'] }],
  };
  snapshot.ap[key] = {
    mi: { n: 10, k: 6, c: [['OP09-056', 3, 0, 5], ['OP09-057', 4, 0, 2]] },
    cv: [{ t: 1, f: 1, n: 10, o: [['', 4], ['OP09-056', 6]] }, { t: 1, f: 0, n: 10, o: [['OP09-057', 10]] }],
  };
  const cards = { 'OP09-056': { name: 'Mr. 2', image: 'OP09-056.webp' }, 'OP09-057': { name: 'Mr. 3' } };
  const html = render(oplay.OplayLeaderPanel, {
    snapshot, cards, leader: snapshot.slice.leaders[0], selected: 'OP09-042', setSelected: () => {},
  });
  const section = (title) => html.slice(html.indexOf(`</span>${title}`), html.indexOf('</section>', html.indexOf(`</span>${title}`)));

  const deckCards = section('Cartas nos decks');
  assert.match(deckCards, /<img[^>]*src="https:\/\/img\.egmanevents\.com\/optcg\/OP09-056\.webp"[^>]*alt="Mr\. 2"/);
  assert.match(deckCards, /bg-black\/65[^>]*>[\s\S]*?80%[\s\S]*?dos decks/);
  assert.match(deckCards, /aria-label="Cópias por deck: 4× em 7, 3× em 1"/);
  assert.doesNotMatch(deckCards, /<table/);

  const hand = section('Mão inicial');
  assert.match(hand, /Mantidas ou buscadas[\s\S]*?alt="Mr\. 2"[\s\S]*?50%[\s\S]*?\+20/);
  assert.match(hand, /Devolvidas no mulligan[\s\S]*?alt="Mr\. 3"[\s\S]*?20%[\s\S]*?−20/);
  assert.doesNotMatch(hand, /<table/);

  const decks = section('Decks populares');
  assert.match(decks, /alt="Mr\. 2"[\s\S]*?>2<\/span>/);
  assert.match(decks, /alt="Mr\. 3"[\s\S]*?>1<\/span>/);
  assert.match(decks, /60%/);

  const curve = section('Curva mais comum');
  assert.match(curve, /T1/);
  assert.match(curve, /1º[\s\S]*?Sem jogada[\s\S]*?40%[\s\S]*?alt="Mr\. 2"[\s\S]*?60%/);
  assert.match(curve, /2º[\s\S]*?alt="Mr\. 3"[\s\S]*?100%/);
  assert.doesNotMatch(curve, /<table/);
  for (const part of [deckCards, hand, decks, curve]) {
    assert.match(part, /<button[^>]*aria-label="Ampliar carta Mr\. 2[^"]*"[^>]*>[\s\S]*?<img[^>]*alt="Mr\. 2"/);
  }
});

test('abas e ordenação OPlay usam abas acopladas e controle segmentado', () => {
  const snapshot = JSON.parse(readFileSync('test/fixtures/oplay.json', 'utf8'));
  const tabs = render(oplay.Oplay, { snapshot, cards: {}, edition: snapshot.format });
  const active = tabs.match(/<button[^>]*aria-selected="true"[^>]*>/)?.[0];
  assert.match(active, /rounded-t-box/);
  assert.doesNotMatch(tabs, /border-b-2/);
  const matrix = render(oplay.OplayMatchupsPanel, { snapshot, cards: {} });
  assert.match(matrix, /role="group" aria-label="Ordenar matriz" class="[^"]*rounded-full border border-line p-0\.5/);
});

test('demais páginas usam botões, filtros e seções do design system', () => {
  const how = render(ui.HowToRead, {});
  assert.match(how, /<summary class="[^"]*uppercase[^"]*tracking-\[0\.08em\]/);
  assert.doesNotMatch(how, /<details class="[^"]*bg-sheet/);
  for (const file of ['App.jsx', 'pages.jsx', 'ranked.jsx']) {
    const source = readFileSync(new URL(`../site/src/${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /min-h-11 (?:whitespace-nowrap )?rounded-box border border-line|h-11 (?:shrink-0 )?rounded-box border border-line/, `${file} mantém botão antigo`);
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createOplaySnapshot, saveOplaySnapshot } from '../src/oplay.mjs';
import * as collector from '../src/oplay.mjs';

function collection() {
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/oplay.json', import.meta.url), 'utf8'));
  const original = fixture.slice.leaders[0];
  const sourceKey = `fmt|top20|${original.l}`;
  const leaders = Array.from({ length: 12 }, (_, i) => ({
    ...structuredClone(original),
    l: `OP99-${String(i + 1).padStart(3, '0')}`,
  }));
  for (const leader of leaders) {
    leader.m = leaders.map(({ l }) => ({ o: l, g: 2, w: 1, gf: 1, wf: 1 }));
  }
  const decks = Object.fromEntries(leaders.map(({ l }) => [`fmt|top20|${l}`, structuredClone(fixture.decks[sourceKey])]));
  const ap = Object.fromEntries(leaders.map(({ l }) => [`fmt|top20|${l}`, structuredClone(fixture.ap[sourceKey])]));
  const tier = [
    fixture.tier[0],
    ...leaders.map(({ l, g }, i) => ({
      cells: [String(i + 1), l, String(g), '1-0', '1', '100%', '100%', '100%', '100%', '1%'],
      images: [{ src: `https://cards.example/${l}.webp`, alt: l }],
    })),
  ];
  const matrix = [
    ['Opponent\nPlayer', ...leaders.map(({ l }) => l), 'vs top 12'],
    ...leaders.map(({ l }) => [
      l,
      ...leaders.map((opponent) => l === opponent.l
        ? 'Mirror\n1st\n50%\n2nd\n50%\n1'
        : '50%\n1st\n50%\n2nd\n50%\n2'),
      '50%\n2',
    ]),
  ];
  return {
    format: fixture.format,
    sliceResponse: { gen: fixture.generatedAt, slice: { ...fixture.slice, leaders } },
    decksResponse: { decks, ap, cards: fixture.cards },
    tier,
    matrix,
  };
}

test('monta retrato com dados dos líderes atuais e descarta decks de outros filtros', () => {
  const input = collection();
  input.decksResponse.decks['other|leader'] = {};
  input.decksResponse.ap['other|leader'] = {};

  const snapshot = createOplaySnapshot(input);

  assert.equal(snapshot.generatedAt, input.sliceResponse.gen);
  assert.deepEqual(Object.keys(snapshot.decks), input.sliceResponse.slice.leaders.map(({ l }) => `fmt|top20|${l}`));
  assert.deepEqual(Object.keys(snapshot.ap), Object.keys(snapshot.decks));
  assert.deepEqual(snapshot.cards, input.decksResponse.cards);
  assert.deepEqual(snapshot.tier, input.tier);
  assert.deepEqual(snapshot.matrix, input.matrix);
});

test('não substitui o retrato anterior quando faltam dados ou a matriz está incompleta', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'oplay-collector-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'latest.json');
  writeFileSync(path, 'retrato anterior');

  const incompleteDeck = collection();
  delete incompleteDeck.decksResponse.ap['fmt|top20|OP99-001'];
  assert.throws(() => saveOplaySnapshot(path, incompleteDeck), /OP99-001/);
  assert.equal(readFileSync(path, 'utf8'), 'retrato anterior');

  const incompleteMatrix = collection();
  incompleteMatrix.matrix.pop();
  assert.throws(() => saveOplaySnapshot(path, incompleteMatrix), /matriz/i);
  assert.equal(readFileSync(path, 'utf8'), 'retrato anterior');

  const staleTier = collection();
  staleTier.tier[1].cells[2] = '999';
  assert.throws(() => saveOplaySnapshot(path, staleTier), /tier.*jogos/i);
  assert.equal(readFileSync(path, 'utf8'), 'retrato anterior');

  const staleMatrix = collection();
  staleMatrix.matrix[1][2] = '50%\n1st\n50%\n2nd\n50%\n999';
  assert.throws(() => saveOplaySnapshot(path, staleMatrix), /matriz.*jogos/i);
  assert.equal(readFileSync(path, 'utf8'), 'retrato anterior');
});

test('o publicador confere os dados recebidos novamente antes de gravá-los', () => {
  const snapshot = createOplaySnapshot({ ...collection(), collectedAt: '2026-12-08T02:05:00.000Z' });
  assert.equal(typeof collector.parseCollectedOplay, 'function');
  assert.equal(snapshot.collectedAt, '2026-12-08T02:05:00.000Z');
  assert.deepEqual(collector.parseCollectedOplay(JSON.stringify(snapshot)), snapshot);
  assert.throws(() => collector.parseCollectedOplay(JSON.stringify({ ...snapshot, collectedAt: 'inválido' })), /inválido/i);
  snapshot.matrix[1][2] = '50%\n1st\n50%\n2nd\n50%\n999';
  assert.throws(() => collector.parseCollectedOplay(JSON.stringify(snapshot)), /matriz.*jogos/i);
});

async function browserPage(t, input, { ranked = true, blocked = false, hydrate = false, cookieDialog = false, lateCookieDialog = false, newCardsDialog = false, staleTier = false } = {}) {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const tierRows = input.tier.map(({ cells, images }, row) =>
    `<tr>${cells.map((cell, i) => {
      const contents = i === 0 && row === 0 ? `${cell}<button>i</button>`
        : i === 0 && cells.length > 1 ? `<span><span>${cell}</span><span>1</span></span>`
          : cell;
      const displayed = staleTier && row === 1 && i === 2 ? '999' : contents;
      return `<td>${displayed}${i === 1 ? images.map(({ src, alt }) => `<img src="${src}" alt="${alt}">`).join('') : ''}</td>`;
    }).join('')}</tr>`).join('');
  const matrixRows = input.matrix.map((row) =>
    `<tr>${row.map((cell) => `<td>${cell.split('\n').map((part) => `<div>${part}</div>`).join('')}</td>`).join('')}</tr>`).join('');
  const html = `<!doctype html><html><body>
    <button aria-pressed="${!hydrate}" aria-label="Format OP18: since it came out">OP18</button>
    <button aria-pressed="${ranked}">Ranked</button>
    <label><button role="switch" aria-checked="${!hydrate}"></button><span>Top 20% only</span></label>
    <button role="tab" aria-selected="true" id="tier-tab">Tier list</button>
    <button role="tab" aria-selected="false" id="matrix-tab">Matchups</button>
    ${cookieDialog ? '<div role="dialog" aria-modal="true" style="position:fixed;inset:0;background:white;z-index:5">Cookies <button id="accept">Accept</button></div>' : ''}
    <table id="tier">${tierRows}</table>
    <table id="matrix" hidden>${matrixRows}</table>
    <script>
      document.querySelector('#accept')?.addEventListener('click', () => {
        document.querySelector('[role="dialog"]').remove();
        if (${newCardsDialog}) {
          const dialog = document.createElement('div');
          dialog.setAttribute('role', 'dialog');
          dialog.style = 'position:fixed;inset:0;background:white;z-index:5';
          dialog.innerHTML = 'New cards! <button aria-label="close"></button>';
          dialog.querySelector('button').onclick = () => dialog.remove();
          document.body.append(dialog);
        }
      });
      if (${lateCookieDialog}) document.querySelector('#tier-tab').addEventListener('pointerover', () => {
        const dialog = document.createElement('div');
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.style = 'position:fixed;inset:0;background:white;z-index:5';
        dialog.innerHTML = 'Cookies <button>Accept</button>';
        dialog.querySelector('button').onclick = () => dialog.remove();
        document.body.append(dialog);
      }, { once: true });
      if (${hydrate}) setTimeout(() => {
        document.querySelector('[aria-label^="Format "]').setAttribute('aria-pressed', 'true');
        document.querySelector('[role="switch"]').setAttribute('aria-checked', 'true');
      }, 250);
      if (${staleTier}) setTimeout(() => {
        document.querySelectorAll('#tier tr')[1].children[2].textContent = '${input.tier[1].cells[2]}';
      }, 1200);
      document.querySelector('#matrix-tab').onclick = () => {
        document.querySelector('#tier').hidden = true;
        document.querySelector('#matrix').hidden = false;
        document.querySelector('#tier-tab').setAttribute('aria-selected', 'false');
        document.querySelector('#matrix-tab').setAttribute('aria-selected', 'true');
      };
    </script>
  </body></html>`;
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'oplaytcg.com') return route.abort();
    if (url.pathname === '/api/meta/slice/en/fmt/top20') {
      return route.fulfill({ status: blocked ? 403 : 200, json: input.sliceResponse });
    }
    if (url.pathname === '/api/meta/decks/en') return route.fulfill({ json: input.decksResponse });
    return route.fulfill({ contentType: 'text/html', body: html });
  });
  return page;
}

test('coleta filtros, endpoints, tier e matriz no navegador', async (t) => {
  const input = collection();
  const page = await browserPage(t, input);
  assert.equal(typeof collector.collectOplay, 'function');
  const started = Date.now();
  const collected = await collector.collectOplay(page);
  assert.ok(Date.parse(collected.collectedAt) >= started && Date.parse(collected.collectedAt) <= Date.now());
  assert.equal(createOplaySnapshot(collected).collectedAt, collected.collectedAt);
  assert.deepEqual(createOplaySnapshot(collected).matrix, input.matrix);
  assert.deepEqual(collected.tier, input.tier);
  assert.equal(collected.format, 'OP18');
});

test('interrompe a coleta quando o filtro ou endpoint não é válido', async (t) => {
  assert.equal(typeof collector.collectOplay, 'function');
  const input = collection();
  const wrongFilter = await browserPage(t, input, { ranked: false });
  await assert.rejects(collector.collectOplay(wrongFilter), /ranked/i);
  const blocked = await browserPage(t, input, { blocked: true });
  await assert.rejects(collector.collectOplay(blocked), /403/);
});

test('aguarda a página restaurar os filtros da URL após o carregamento', async (t) => {
  const page = await browserPage(t, collection(), { hydrate: true });
  const collected = await collector.collectOplay(page);
  assert.equal(collected.format, 'OP18');
});

test('aceita o aviso de cookies autorizado antes de acessar a matriz', async (t) => {
  const page = await browserPage(t, collection(), { cookieDialog: true });
  page.setDefaultTimeout(2000);
  const collected = await collector.collectOplay(page);
  assert.equal(await page.getByRole('dialog').count(), 0);
  assert.equal(collected.matrix.length, 13);
});

test('aceita o aviso de cookies quando aparece durante a interação', async (t) => {
  const page = await browserPage(t, collection(), { lateCookieDialog: true });
  page.setDefaultTimeout(2000);
  const collected = await collector.collectOplay(page);
  assert.equal(await page.getByRole('dialog').count(), 0);
  assert.equal(collected.matrix.length, 13);
});

test('fecha o anúncio de novas cartas depois do aviso de cookies', async (t) => {
  const page = await browserPage(t, collection(), { cookieDialog: true, newCardsDialog: true });
  page.setDefaultTimeout(2000);
  const collected = await collector.collectOplay(page);
  assert.equal(await page.getByRole('dialog').count(), 0);
  assert.equal(collected.matrix.length, 13);
});

test('aguarda a tier list refletir os jogos dos dados carregados', async (t) => {
  const page = await browserPage(t, collection(), { staleTier: true });
  const collected = await collector.collectOplay(page);
  assert.doesNotThrow(() => createOplaySnapshot(collected));
});

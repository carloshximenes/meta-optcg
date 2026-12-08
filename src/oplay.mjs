import { randomUUID } from 'node:crypto';
import { mkdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { validateOplay } from '../site/scripts/build-data.mjs';

const SOURCE_URL = 'https://oplaytcg.com/en/meta-stats?scope=top20&dias=formato';

async function selectedFilters(page) {
  const ranked = page.getByRole('button', { name: 'Ranked', exact: true });
  const top20Label = page.locator('label').filter({ hasText: 'Top 20% only' });
  const top20 = top20Label.getByRole('switch');
  const formatButton = page.locator('button[aria-label^="Format "][aria-pressed="true"]');
  await ranked.waitFor();
  await formatButton.waitFor();
  await top20Label.locator('button[role="switch"][aria-checked="true"]').waitFor();
  if (await ranked.getAttribute('aria-pressed') !== 'true'
    || await top20.getAttribute('aria-checked') !== 'true') {
    throw new Error('OPlay: filtros Ranked e Top 20% não estão ativos');
  }
  if (await formatButton.count() !== 1) throw new Error('OPlay: edição selecionada não identificada');
  const format = (await formatButton.innerText()).trim();
  if (!format) throw new Error('OPlay: edição selecionada vazia');
  return format;
}

async function visibleTable(page) {
  const tables = page.locator('table:visible');
  await tables.first().waitFor();
  if (await tables.count() !== 1) throw new Error('OPlay: tabela não identificada');
  return tables.first();
}

export async function collectOplay(page) {
  const cookies = page.getByRole('dialog').filter({ hasText: 'Cookies' });
  await page.addLocatorHandler(cookies, async (dialog) => {
    await dialog.getByRole('button', { name: 'Accept', exact: true }).click();
  });
  const newCards = page.getByRole('dialog').filter({ hasText: 'New cards!' });
  await page.addLocatorHandler(newCards, async (dialog) => {
    await dialog.getByRole('button', { name: 'close', exact: true }).click();
  });
  const response = await page.goto(SOURCE_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (!response?.ok()) throw new Error(`OPlay: página retornou HTTP ${response?.status() ?? 'desconhecido'}`);
  if (new URL(page.url()).origin !== new URL(SOURCE_URL).origin) {
    throw new Error('OPlay: página redirecionada para outra origem');
  }
  const format = await selectedFilters(page);
  const { sliceResponse, decksResponse } = await page.evaluate(async () => {
    async function read(path) {
      const result = await fetch(path);
      if (!result.ok) throw new Error(`OPlay: ${path} retornou HTTP ${result.status}`);
      return result.json();
    }
    const [sliceResponse, decksResponse] = await Promise.all([
      read('/api/meta/slice/en/fmt/top20'),
      read('/api/meta/decks/en'),
    ]);
    return { sliceResponse, decksResponse };
  });

  const tierTab = page.getByRole('tab', { name: 'Tier list', exact: true });
  await tierTab.click();
  if (await tierTab.getAttribute('aria-selected') !== 'true') throw new Error('OPlay: aba Tier list não selecionada');
  const tierTable = await visibleTable(page);
  if (!Array.isArray(sliceResponse?.slice?.leaders)) throw new Error('OPlay: lista de líderes ausente');
  await page.waitForFunction((leaders) => {
    const tables = [...document.querySelectorAll('table')].filter((table) => table.getClientRects().length);
    if (tables.length !== 1) return false;
    const rows = [...tables[0].querySelectorAll('tr')].filter((row) => row.children.length === 10);
    const entries = rows.slice(1).map((row) => ({
      code: row.querySelector('img')?.src.match(/((?:OP|ST|EB|P)-?\d+-\d+)\.webp/i)?.[1],
      games: row.children[2].textContent.trim().replaceAll(',', ''),
    }));
    return entries.length === leaders.length
      && new Set(entries.map((entry) => entry.code)).size === leaders.length
      && leaders.every((leader) => entries.some((entry) =>
        entry.code === leader.l && /^\d+$/.test(entry.games) && Number(entry.games) === leader.g));
  }, sliceResponse.slice.leaders);
  const tierRows = await tierTable.locator('tr').evaluateAll((rows) => rows.map((row) => {
    const cells = [...row.children].map((cell) => cell.textContent.trim());
    const images = [...row.querySelectorAll('img')].map((image) => ({ src: image.src, alt: image.alt }));
    const walker = document.createTreeWalker(row.children[0], NodeFilter.SHOW_TEXT);
    let node;
    let position = '';
    while ((node = walker.nextNode())) {
      position = node.textContent.trim();
      if (position) break;
    }
    return { cells, images, position };
  }));
  const tier = tierRows.map(({ cells, images, position }, i) => {
    if (i === 0) {
      if (position !== '#') throw new Error('OPlay: cabeçalho da tier list inválido');
      cells[0] = '#';
    } else if (cells.length > 1) {
      const match = /^(\d+)=?$/.exec(position);
      if (!match) throw new Error('OPlay: posição da tier list inválida');
      cells[0] = match[1];
    }
    return { cells, images };
  });

  const matrixTab = page.getByRole('tab', { name: 'Matchups', exact: true });
  await matrixTab.click();
  if (await matrixTab.getAttribute('aria-selected') !== 'true') throw new Error('OPlay: aba Matchups não selecionada');
  const matrixTable = await visibleTable(page);
  const matrix = await matrixTable.locator('tr').evaluateAll((rows) =>
    rows.map((row) => [...row.children].map((cell) => cell.innerText.trim())));
  if (await selectedFilters(page) !== format) throw new Error('OPlay: filtros mudaram durante a coleta');
  return { format, sliceResponse, decksResponse, tier, matrix, collectedAt: new Date().toISOString() };
}

export function createOplaySnapshot({ format, sliceResponse, decksResponse, tier, matrix, collectedAt }) {
  const leaders = sliceResponse?.slice?.leaders;
  if (!Array.isArray(leaders) || leaders.length < 12) {
    throw new Error('OPlay: lista de líderes inválida ou insuficiente para a matriz');
  }
  if (!decksResponse?.decks || !decksResponse?.ap || !decksResponse?.cards) {
    throw new Error('OPlay: dados de decks, análises ou cartas ausentes');
  }

  const decks = {};
  const ap = {};
  for (const leader of leaders) {
    const key = `fmt|top20|${leader.l}`;
    if (!decksResponse.decks[key] || !decksResponse.ap[key]) {
      throw new Error(`OPlay: dados ausentes para o líder ${leader.l}`);
    }
    decks[key] = decksResponse.decks[key];
    ap[key] = decksResponse.ap[key];
  }

  if (!Array.isArray(matrix) || matrix.length !== 13
    || matrix.some((row) => !Array.isArray(row) || row.length !== 14)
    || matrix[0][0] !== 'Opponent\nPlayer' || matrix[0][13] !== 'vs top 12') {
    throw new Error('OPlay: matriz de confrontos inválida ou incompleta');
  }
  const matrixLeaders = matrix[0].slice(1, 13);
  const leaderCodes = new Set(leaders.map((leader) => leader.l));
  if (new Set(matrixLeaders).size !== 12 || matrixLeaders.some((code) => !leaderCodes.has(code))
    || matrix.slice(1).some((row, i) => row[0] !== matrixLeaders[i])) {
    throw new Error('OPlay: líderes da matriz de confrontos inválidos');
  }

  const snapshot = {
    format,
    source: 'OPlayTCG',
    url: SOURCE_URL,
    scope: 'top20',
    generatedAt: sliceResponse.gen,
    ...(collectedAt !== undefined && { collectedAt }),
    slice: sliceResponse.slice,
    decks,
    ap,
    cards: decksResponse.cards,
    tier,
    matrix,
  };
  validateOplay(snapshot);
  const leadersByCode = new Map(leaders.map((leader) => [leader.l, leader]));
  for (const row of tier.slice(1).filter((entry) => entry.cells.length > 1)) {
    const code = row.images[0].src.match(/((?:OP|ST|EB|P)-?\d+-\d+)\.webp/i)[1];
    const games = row.cells[2].replaceAll(',', '');
    if (!/^\d+$/.test(games) || Number(games) !== leadersByCode.get(code).g) {
      throw new Error(`OPlay: tier list com jogos divergentes para ${code}`);
    }
  }
  const minimumGames = Math.min(...matrixLeaders.map((code) => leadersByCode.get(code).g));
  if (leaders.some((leader) => !matrixLeaders.includes(leader.l) && leader.g > minimumGames)) {
    throw new Error('OPlay: matriz não contém os 12 líderes mais jogados');
  }
  for (const row of matrix.slice(1)) {
    const leader = leadersByCode.get(row[0]);
    for (const [i, opponent] of matrixLeaders.entries()) {
      const matchup = leader.m.find((entry) => entry.o === opponent);
      const mirror = leader.l === opponent;
      const cell = row[i + 1];
      const games = cell.split('\n').at(-1).replaceAll(',', '');
      const expected = mirror ? matchup?.g / 2 : matchup?.g;
      if (!/^\d+$/.test(games) || Number(games) !== expected
        || (mirror && !cell.startsWith('Mirror\n'))) {
        throw new Error(`OPlay: matriz com jogos divergentes para ${leader.l} e ${opponent}`);
      }
    }
  }
  return snapshot;
}

export function parseCollectedOplay(content) {
  const snapshot = JSON.parse(content);
  validateOplay(snapshot);
  if (snapshot.url !== SOURCE_URL) throw new Error('OPlay: URL da fonte inválida');
  return createOplaySnapshot({
    format: snapshot.format,
    collectedAt: snapshot.collectedAt,
    sliceResponse: { gen: snapshot.generatedAt, slice: snapshot.slice },
    decksResponse: { decks: snapshot.decks, ap: snapshot.ap, cards: snapshot.cards },
    tier: snapshot.tier,
    matrix: snapshot.matrix,
  });
}

export function saveOplaySnapshot(path, input) {
  const snapshot = createOplaySnapshot(input);
  const directory = dirname(path);
  mkdirSync(directory, { recursive: true });
  const temporary = join(directory, `.oplay-${randomUUID()}.tmp`);
  try {
    writeFileSync(temporary, JSON.stringify(snapshot) + '\n', { flag: 'wx' });
    renameSync(temporary, path);
  } finally {
    try {
      unlinkSync(temporary);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return snapshot;
}

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from '../site/node_modules/vite/dist/node/index.js';

let server, browser, page, source;

before(async () => {
  const simulator = JSON.parse(readFileSync('data/ranked/matchups_lw.json', 'utf8'));
  source = simulator.source;
  simulator.leaders = simulator.leaders.slice(0, 2);
  simulator.extracted_at = '2026-12-03T02:03:00Z';
  simulator.total_matches = 141438;
  simulator.format = 'LW - Standard';
  const snapshot = { format: simulator.format, date: simulator.extracted_at.slice(0, 10), source: simulator.source, simulator };
  const leaderboard = {
    game_mode: 'mode_0 (Ranked Standard)', snapshot_at: '2026-12-03T17:35:46Z',
    global: { snapshot_at: '2026-12-03T20:13:07Z', total_ranked_players: 100, top100: [] },
    brazil: { total_ranked_players: 10, top20: [] },
  };
  server = await createServer({
    configFile: 'site/vite.config.js', root: 'site', server: { port: 0, host: '127.0.0.1', hmr: false },
    plugins: [{
      name: 'ranked-navigation-test',
      resolveId(id) { return id === 'virtual:ranked-navigation-test' ? '\0ranked-navigation-test' : null; },
      load(id) {
        if (id !== '\0ranked-navigation-test') return null;
        return `
          import React from 'react';
          import { createRoot } from 'react-dom/client';
          import { Ranked } from '/src/ranked.jsx';
          import '/src/index.css';
          const empty = new URLSearchParams(location.search).has('empty');
          const noLeaderboard = new URLSearchParams(location.search).has('noLeaderboard');
          createRoot(document.getElementById('root')).render(React.createElement(Ranked, {
            snapshots: empty ? [] : [${JSON.stringify(snapshot)}],
            leaderboard: noLeaderboard ? null : ${JSON.stringify(leaderboard)}, cards: {}
          }));
        `;
      },
      configureServer(vite) {
        vite.middlewares.use('/ranked-test', (_req, res) => {
          res.setHeader('Content-Type', 'text/html');
          res.end('<div id="root"></div><script type="module">import "/@vite/env"; import "/@id/virtual:ranked-navigation-test";</script>');
        });
      },
    }],
  });
  await server.listen();
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/ranked-test`);
});

after(async () => { await browser?.close(); await server?.close(); });

test('Ranked separa os rankings e as três visões do simulador', async () => {
  const tabs = page.getByRole('tab');
  assert.deepEqual(await tabs.allTextContents(), ['Top 100 Global', 'Top 20 Brasil', 'Top 20 Líderes', 'Confrontos', 'Por líder']);
  assert.equal(await page.getByText('mode_0 (Ranked Standard)').count(), 0);
  assert.match(await page.locator('body').textContent(), /Extraído em/);
  const metadata = page.getByText(/^(Extraído em|Data de extração:)/);
  const metadataStyle = async () => metadata.evaluate((element) => {
    const style = getComputedStyle(element);
    return { fontSize: style.fontSize, fontFamily: style.fontFamily, fontWeight: style.fontWeight, lineHeight: style.lineHeight, marginTop: style.marginTop };
  });
  const globalStyle = await metadataStyle();
  assert.match(await metadata.textContent(), /^Extraído em 03\/12\/2026, 17:13 \(Brasília\) · 100 jogadores classificados\./);
  assert.notEqual(globalStyle.fontSize, await page.locator('body').evaluate((element) => getComputedStyle(element).fontSize));
  await page.getByRole('tab', { name: 'Top 100 Global' }).focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.getByRole('tab', { name: 'Top 20 Brasil' }).getAttribute('aria-selected'), 'true');
  assert.match(await metadata.textContent(), /^Extraído em 03\/12\/2026, 14:35 \(Brasília\) · 10 jogadores classificados\./);
  assert.deepEqual(await metadataStyle(), globalStyle);
  assert.equal(await page.getByText('mode_0 (Ranked Standard)').count(), 0);
  assert.match(await page.locator('body').textContent(), /Extraído em/);
  await page.getByRole('tab', { name: 'Top 20 Líderes', exact: true }).click();
  assert.match(await metadata.textContent(), /^Extraído em 02\/12\/2026, 23:03 \(Brasília\) · 141\.438 partidas · LW - Standard/);
  assert.deepEqual(await metadataStyle(), globalStyle);
  assert.equal(await page.getByRole('region', { name: 'Tabela do ranking Ranked' }).count(), 1);
  assert.equal(await page.getByRole('region', { name: 'Matriz de confrontos Ranked' }).count(), 0);
  await page.getByRole('tab', { name: 'Confrontos', exact: true }).click();
  assert.match(await metadata.textContent(), /^Extraído em 02\/12\/2026, 23:03 \(Brasília\)/);
  assert.deepEqual(await metadataStyle(), globalStyle);
  assert.equal(await page.getByRole('region', { name: 'Matriz de confrontos Ranked' }).count(), 1);
  assert.equal(await page.getByRole('region', { name: 'Tabela do ranking Ranked' }).count(), 0);
  await page.getByRole('tab', { name: 'Por líder' }).click();
  assert.match(await metadata.textContent(), /^Extraído em 02\/12\/2026, 23:03 \(Brasília\)/);
  assert.deepEqual(await metadataStyle(), globalStyle);
  assert.equal(await page.getByText('Escolha um líder').count(), 1);
  assert.equal(await page.getByRole('region', { name: 'Matriz de confrontos Ranked' }).count(), 0);
});

test('abas do simulador permanecem disponíveis sem ranking ou dados', async () => {
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/ranked-test?noLeaderboard`);
  assert.ok((await page.locator('body').textContent()).includes(source));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/ranked-test?noLeaderboard&empty`);
  assert.deepEqual(await page.getByRole('tab').allTextContents(), ['Top 20 Líderes', 'Confrontos', 'Por líder']);
  for (const name of ['Top 20 Líderes', 'Confrontos', 'Por líder']) {
    await page.getByRole('tab', { name, exact: true }).click();
    assert.match(await page.locator('body').textContent(), /Nenhum levantamento Ranked disponível/);
  }
});

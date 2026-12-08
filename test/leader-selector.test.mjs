import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from '../site/node_modules/vite/dist/node/index.js';

let server, browser, page;

before(async () => {
  server = await createServer({
    configFile: 'site/vite.config.js', root: 'site',
    server: { port: 0, host: '127.0.0.1', hmr: false },
    plugins: [{
      name: 'leader-selector-test',
      resolveId(id) { return id === 'virtual:leader-selector-test' ? '\0leader-selector-test' : null; },
      load(id) {
        if (id !== '\0leader-selector-test') return null;
        return `
          import React, { useState } from 'react';
          import { createRoot } from 'react-dom/client';
          import { LeaderSelector } from '/src/leader-table.jsx';
          const names = { 'OP18-002': 'Saint Gunko', 'OP17-039': 'Rocks.D.Xebec', 'OP18-100': 'Buggy',
            'EB01-001': 'Édward', 'ST10-002': 'Luffy', 'P-099': 'Shanks', 'PRB01-001': 'Sanji' };
          const options = Object.keys(names).reverse().map(code => ({ code, detail: code }));
          function App() {
            const [selected, setSelected] = useState('OP17-039');
            return React.createElement(LeaderSelector, { options, selected, onSelect: setSelected,
              cards: {}, nameOf: code => names[code] });
          }
          createRoot(document.getElementById('root')).render(React.createElement(App));
        `;
      },
      configureServer(vite) {
        vite.middlewares.use('/selector-test', (_req, res) => {
          res.setHeader('Content-Type', 'text/html');
          res.end('<div id="root"></div><script type="module">import "/@vite/env"; import "/@id/virtual:leader-selector-test";</script>');
        });
      },
    }],
  });
  await server.listen();
  browser = await chromium.launch();
  page = await browser.newPage();
  page.on('pageerror', (error) => console.error(error));
  page.on('console', (message) => { if (message.type() === 'error') console.error(message.text()); });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/selector-test`);
});

after(async () => {
  await browser?.close();
  await server?.close();
});

test('seletor busca por nome e código e ordena séries e códigos decrescentes', async () => {
  await page.getByLabel('Escolher líder: Rocks.D.Xebec · OP17-039').click();
  const results = page.getByRole('group', { name: 'Líderes disponíveis' });
  const codes = () => results.locator('button').allTextContents();
  assert.deepEqual((await codes()).map((text) => text.match(/(?:OP|EB|ST|PRB)\d+-\d+|P-\d+/)[0]),
    ['OP18-100', 'OP18-002', 'OP17-039', 'EB01-001', 'ST10-002', 'P-099', 'PRB01-001']);
  assert.deepEqual(await results.locator('legend').allTextContents(),
    ['OP18', 'OP17', 'EB01', 'ST10', 'P', 'PRB01']);
  const search = page.getByRole('searchbox', { name: 'Buscar líder por nome ou código' });
  await search.fill('edward');
  assert.deepEqual((await codes()).map((text) => text.match(/EB01-001/)[0]), ['EB01-001']);
  assert.deepEqual(await results.locator('legend').allTextContents(), ['EB01']);
  await search.fill('op18-002');
  assert.equal(await results.locator('button').count(), 1);
  await search.press('Tab');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('details').getAttribute('open'), null);
  assert.match(await page.locator('summary').getAttribute('aria-label'), /Saint Gunko/);
  assert.equal(await page.locator('summary').evaluate((element) => element === document.activeElement), true);
  await page.keyboard.press('Enter');
  assert.equal(await search.inputValue(), '');
  await search.fill('inexistente');
  assert.equal(await results.locator('button').count(), 0);
  assert.match(await results.textContent(), /Nenhum líder encontrado/);
});

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../site/node_modules/vite/dist/node/index.js';

let server, closeOnBackdropClick;
before(async () => {
  server = await createServer({ configFile: 'site/vite.config.js', root: 'site', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
  ({ closeOnBackdropClick } = await server.ssrLoadModule('/src/card-zoom.jsx'));
});
after(async () => { await server?.close(); });

test('clique fora fecha o modal, sem fechar ao clicar dentro', () => {
  let closed = 0;
  const dialog = {
    getBoundingClientRect: () => ({ left: 100, right: 300, top: 100, bottom: 400 }),
    close: () => { closed += 1; },
  };
  closeOnBackdropClick({ currentTarget: dialog, target: dialog, clientX: 150, clientY: 150 });
  closeOnBackdropClick({ currentTarget: dialog, target: {}, clientX: 0, clientY: 0 });
  assert.equal(closed, 0);
  closeOnBackdropClick({ currentTarget: dialog, target: dialog, clientX: 99, clientY: 150 });
  assert.equal(closed, 1);
});

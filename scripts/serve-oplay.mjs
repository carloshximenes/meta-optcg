import { chromium } from 'playwright';
import { collectOplay, createOplaySnapshot } from '../src/oplay.mjs';
import { createOplayService } from '../src/oplay-service.mjs';

const server = createOplayService({
  collect: async (signal) => {
    const browser = await chromium.launch({ headless: false, chromiumSandbox: true });
    let closing;
    const close = () => {
      closing ??= browser.close();
      return closing;
    };
    const abort = () => {
      close().catch((error) => console.error('Falha ao encerrar navegador:', error));
    };
    try {
      if (signal.aborted) throw new Error('Coleta OPlay cancelada');
      signal.addEventListener('abort', abort, { once: true });
      const page = await browser.newPage();
      return JSON.stringify(createOplaySnapshot(await collectOplay(page))) + '\n';
    } finally {
      signal.removeEventListener('abort', abort);
      await close();
    }
  },
});

server.listen(3000, '0.0.0.0', () => console.log('Serviço de coleta OPlay iniciado'));

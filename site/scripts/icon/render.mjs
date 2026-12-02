// Gera os ícones do app (public/icon-*.png) a partir de icon.html. Rodar: node site/scripts/icon/render.mjs (na raiz, com Playwright).
import { chromium } from 'playwright';
const b = await chromium.launch();
const out = new URL('../../public/', import.meta.url).pathname;
for (const s of [512,192,180]) {
  const p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: s/512 });
  await p.goto(new URL('./icon.html', import.meta.url).href); await p.waitForTimeout(300);
  await p.locator('.i').screenshot({ path: out + (s===180?'apple-touch-icon.png':`icon-${s}.png`) });
}
await b.close();

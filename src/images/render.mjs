// Renderiza o HTML das imagens em JPEG com o Playwright (Chromium).
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { summaryHtml, decksHtml, top8Of } from './templates.mjs';
import { deckUrlOf } from '../normalize.mjs';

const slug = (s) =>
  String(s ?? 'torneio')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

async function shot(page, html, file) {
  await page.setContent(html, { waitUntil: 'load', timeout: 60000 });
  // Espera as imagens das cartas (ou o fallback com o código, se alguma falhar).
  await page
    .waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 30000 })
    .catch(() => {});
  await page.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 85 });
  return file;
}

/**
 * Gera as imagens de um torneio em `<outDir>/<data>_<nome>/`.
 * @returns {Promise<string[]>} caminhos das imagens geradas (JPEG)
 */
export async function renderTournamentImages(browser, t, byCode, outDir) {
  const dir = join(outDir, `${t.start_date}_${slug(t.tournament_name)}`);
  mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  const files = [await shot(page, summaryHtml(t, byCode), join(dir, '1-resumo.jpg'))];
  const top8 = top8Of(t);
  const g1 = top8.slice(0, 4);
  const g2 = top8.slice(4, 8);
  if (g1.length) files.push(await shot(page, decksHtml(t, g1, byCode), join(dir, '2-decks-1a4.jpg')));
  if (g2.some((r) => deckUrlOf(r))) files.push(await shot(page, decksHtml(t, g2, byCode), join(dir, '3-decks-5a8.jpg')));
  await page.close();
  return files;
}

/** Abre o Chromium (no Actions vem do `playwright install`; local pode usar CHROME_PATH). */
export function launchBrowser() {
  return chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
}

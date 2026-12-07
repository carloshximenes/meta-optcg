import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { collectOplay, saveOplaySnapshot } from '../src/oplay.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = process.env.OPLAY_OUTPUT || join(root, 'data', 'oplay', 'latest.json');

async function main() {
  const browser = await chromium.launch({ headless: false, chromiumSandbox: true });
  try {
    const page = await browser.newPage();
    const result = await collectOplay(page);
    const snapshot = saveOplaySnapshot(output, result);
    console.log(`OPlay ${snapshot.format}: ${snapshot.slice.n} jogos, ${snapshot.slice.leaders.length} líderes`);
    console.log(`Data da fonte: ${snapshot.generatedAt}`);
    console.log(`Líderes mais jogados: ${snapshot.slice.leaders.slice(0, 5).map((leader) => leader.l).join(', ')}`);
    console.log(`Retrato salvo em ${output}`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(`Falha na coleta OPlay: ${error.message}`);
  process.exitCode = 1;
});

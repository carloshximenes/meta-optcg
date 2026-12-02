// Abre a página num browser real e confirma que o conteúdo carrega (sem desafio Cloudflare)
// e que as imagens de cartas podem ser baixadas.
import { appendFileSync } from 'node:fs';
import { chromium } from 'playwright';

const out = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1400 } });
const imagens = [];
page.on('response', (r) => {
  if (r.request().resourceType() === 'image') imagens.push(r.status());
});

let ok = false;
try {
  await page.goto('https://deckbuilder.egmanevents.com/optcg/tournaments?format=OP18', { waitUntil: 'networkidle', timeout: 60000 });
  const texto = await page.innerText('body');
  ok = /players/i.test(texto) && !/just a moment|verify you are human/i.test(texto);
  await page.screenshot({ path: 'teste-pagina.png' });
  out.push(`| Página no browser | ${ok ? '✅ conteúdo carregou' : '❌ não carregou (possível desafio Cloudflare)'} |`);
  const imgOk = imagens.filter((s) => s < 400).length;
  out.push(`| Imagens carregadas | ${imgOk}/${imagens.length} ${imgOk ? '✅' : '❌'} |`);
} catch (e) {
  out.push(`| Página no browser | ❌ erro: ${e.message} |`);
}
await browser.close();

const resumo = ['', '## Teste com browser automático', '', '| Teste | Resultado |', '|---|---|', ...out].join('\n');
console.log(resumo);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumo + '\n');
if (!ok) process.exit(1);

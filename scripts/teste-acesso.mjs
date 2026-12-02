// Testa se o GitHub Actions consegue ler os dados do Egman Deck Builder.
// Escreve o resultado no resumo do workflow e falha se algo for bloqueado.
import { appendFileSync } from 'node:fs';

const BASE = 'https://deckbuilder.egmanevents.com';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const testes = [
  { nome: 'Lista de torneios (API)', url: `${BASE}/api/tournaments/optcg`, json: true },
  { nome: 'Cartas (API)', url: `${BASE}/api/cards/optcg`, json: true },
  { nome: 'Página do site (HTML)', url: `${BASE}/optcg/tournaments?format=OP18` },
];

const linhas = ['| Teste | HTTP | Tamanho | Resultado |', '|---|---|---|---|'];
let falhou = false;
let torneios = null;

async function testar(t) {
  try {
    const r = await fetch(t.url, { headers: { 'User-Agent': UA, Accept: t.json ? 'application/json' : 'text/html' } });
    const corpo = await r.text();
    const cf = r.headers.get('cf-mitigated') || (/just a moment|cf-chl|challenge-platform/i.test(corpo) ? 'challenge' : '');
    let ok = r.ok && !cf;
    let detalhe = ok ? '✅ OK' : `❌ bloqueado${cf ? ' (Cloudflare: ' + cf + ')' : ''}`;
    if (ok && t.json) {
      try {
        const dados = JSON.parse(corpo);
        if (t.url.includes('/tournaments/')) torneios = dados;
        detalhe += ` · ${Array.isArray(dados) ? dados.length + ' itens' : 'JSON'}`;
      } catch { ok = false; detalhe = '❌ resposta não é JSON (provável página de bloqueio)'; }
    }
    if (!ok) falhou = true;
    linhas.push(`| ${t.nome} | ${r.status} | ${Math.round(corpo.length / 1024)} KB | ${detalhe} |`);
  } catch (e) {
    falhou = true;
    linhas.push(`| ${t.nome} | — | — | ❌ erro de rede: ${e.message} |`);
  }
}

for (const t of testes) await testar(t);

// Imagem de uma carta (usada nas imagens das decklists)
if (torneios) {
  const op18 = torneios.filter((x) => x.format === 'OP18');
  const ultimo = op18.sort((a, b) => b.start_date.localeCompare(a.start_date))[0];
  linhas.push('', `**Torneios OP18 lidos:** ${op18.length} · mais recente: ${ultimo?.tournament_name} (${ultimo?.start_date})`);
  const deckUrl = ultimo?.tournament_results?.find((r) => r.deck_list_url?.length)?.deck_list_url[0];
  linhas.push(`**Exemplo de decklist:** ${deckUrl ? '✅ presente' : '⚠️ não encontrada'}`);
}

const resumo = ['## Teste de acesso ao Egman Deck Builder', '', ...linhas, '', falhou ? '### ❌ Houve bloqueio — a coleta deve ir para a VPS' : '### ✅ Sem bloqueio pela API'].join('\n');
console.log(resumo);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumo + '\n');
if (falhou) process.exit(1);

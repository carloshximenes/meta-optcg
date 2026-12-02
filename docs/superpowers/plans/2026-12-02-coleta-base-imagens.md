# Coleta + base + imagens (etapa 1) — Plano de implementação

> **Para agentes:** use superpowers:executing-plans para seguir este plano tarefa a tarefa. Os passos usam checkbox (`- [ ]`).

**Objetivo:** um workflow do GitHub Actions que, de hora em hora, coleta os torneios do Egman Deck Builder, guarda o histórico no repositório, reconstrói a base SQLite e as estatísticas por líder, e gera as imagens dos torneios novos (disponíveis como artifact da execução).

**Arquitetura:** os JSON brutos de cada torneio (`data/tournaments/<id>.json`) são a fonte de verdade. A cada execução, o SQLite (`data/meta.sqlite`) e as estatísticas (`data/stats/<formato>.json`) são reconstruídos a partir deles. As imagens são HTML gerado por funções puras, renderizado pelo Playwright.

**Stack:** Node.js 24 (ESM, JavaScript puro, sem build), `node:sqlite` embutido, `node:test` para os testes, Playwright (Chromium) para as imagens.

**Spec:** `docs/2026-12-01-meta-optcg-design.md`

**Fora desta etapa:** painel (GitHub Pages) e envio para o WhatsApp. O ponto de entrada já devolve a lista de torneios novos e os caminhos das imagens, que é o que o módulo de envio vai consumir.

## Restrições globais

- Endpoint de torneios: `https://deckbuilder.egmanevents.com/api/tournaments/optcg`; endpoint de cartas: `https://deckbuilder.egmanevents.com/api/cards/optcg`.
- Imagem de carta: `https://img.egmanevents.com/optcg/<_defaultImagePath>` (o caminho vem do JSON da carta; alguns têm sufixo `-r<número>`).
- No máximo 1 consulta por execução a cada endpoint; User-Agent de navegador.
- Formato acompanhado e cobertura mínima vêm de `config.json`: `{"format": "OP18", "minCoverage": 0.9, "imageMaxAgeDays": 3}`.
- Agendamento: de hora em hora entre 8h e 23h de Brasília (UTC−3) → cron `0 0-2,11-23 * * *`.
- Ações do GitHub em versões com Node 24: `actions/checkout@v6`, `actions/setup-node@v6`, `actions/upload-artifact@v6`, `actions/cache@v5`.

## Dados reais que o código precisa aguentar (verificados no endpoint)

- `deck_type` sujo: espaços no fim (`"OP13-001 "`), nome junto (`"OP11-041 Nami"`), número sem zero à esquerda (`"OP09-81"`), `null`, `"Other"`, só nome (`"Vinsmoke Reiju"`).
- `leader_breakdown` pode faltar; `player_count` pode ser `null`; `event_type` pode ser `null` ou `"Total Leader Data"`.
- `deck_list_url` é um array com 1 URL ou `null`.
- Colocações repetidas (empates, ex.: vários 5º).
- Contagem de líderes incompleta (Alicante: 100 de 1536).

## Revisão: onde é mais provável quebrar

1. **Site devolve página de bloqueio/HTML em vez de JSON** → a execução falha com mensagem clara e **não apaga nem altera** dados existentes. (Teste em Task 2.)
2. **`deck_type` sujo** → `"OP09-81"`, `"OP09-081 "` e `"OP09-081 Buggy"` contam como o mesmo líder. (Teste em Task 1.)
3. **Primeira execução (backfill de 441 torneios)** → não gera 441 conjuntos de imagens: só os do formato acompanhado com até `imageMaxAgeDays` dias. (Teste em Task 5.)
4. **Torneio sem participantes registrados ou com `player_count` nulo** → fica fora da conversão, sem dividir por zero. (Teste em Task 3.)
5. **Top 32 sem dados** → só conta torneios que publicaram pelo menos 32 resultados; senão `null` ("n/d"), nunca 0. (Teste em Task 3.)

---

### Task 1: Normalização de líder e parsing de decklist

**Arquivos:** criar `src/normalize.mjs`, `test/normalize.test.mjs`

**Produz:**
- `normalizeLeader(raw: string|null) -> string|null`: retira espaços; extrai o código inicial `/^([A-Z]+\d*)-(\d+)/i` e preenche o número com 3 dígitos (`OP09-81` → `OP09-081`), em maiúsculas; sem código, devolve o texto limpo; `null`, vazio ou `"Other"` → `null`.
- `parseDeckUrl(url: string|null) -> {code: string, qty: number}[]`: lê o parâmetro `deck` (`CODE:QTD,...`); URL nula ou inválida → `[]`.

- [ ] Teste: `normalizeLeader('OP09-81') === 'OP09-081'`, `normalizeLeader('OP11-041 Nami') === 'OP11-041'`, `normalizeLeader('OP13-001 ') === 'OP13-001'`, `normalizeLeader('P-117 Nami') === 'P-117'`, `normalizeLeader('Other') === null`, `normalizeLeader('Vinsmoke Reiju') === 'Vinsmoke Reiju'`; `parseDeckUrl` do exemplo do 2º lugar do ChinoizeCup #142 devolve 16 entradas, a primeira `{code:'OP11-040', qty:1}`, soma 51.
- [ ] Rodar `node --test` → falha; implementar; rodar → passa; commit.

### Task 2: Coleta e armazenamento bruto

**Arquivos:** criar `src/fetch.mjs`, `src/store.mjs`, `test/store.test.mjs`, `test/fixtures/tournaments.json` (3 torneios sintéticos com as particularidades acima), `test/fixtures/cards.json`

**Produz:**
- `fetchJson(url: string) -> Promise<any>`: User-Agent de navegador; se o status não for 200 ou o corpo não for JSON, lança `Error` cuja mensagem contém `"bloqueio"` e o status.
- `saveTournaments(list: object[], dir: string) -> string[]`: grava `<dir>/<id>.json` (JSON formatado) só para ids que ainda não existem ou cujo conteúdo mudou; devolve os ids **novos**.
- `loadTournaments(dir: string) -> object[]`.
- `saveCards(cards: object[], file: string)`: grava só `card_code, name, category, color, _defaultImagePath`.

- [ ] Teste: `saveTournaments` num diretório vazio devolve os 3 ids; segunda chamada com a mesma lista devolve `[]`; com um torneio a mais devolve só esse id. `fetchJson` contra um servidor local (`node:http`) que responde HTML com status 403 lança erro com "bloqueio".
- [ ] Falha → implementar → passa → commit.

### Task 3: Estatísticas por líder e lista consenso

**Arquivos:** criar `src/stats.mjs`, `test/stats.test.mjs`

**Consome:** `normalizeLeader`, `parseDeckUrl`.
**Produz:**
- `coverage(t) -> number`: soma de `leader_breakdown[].count` ÷ `player_count`; sem dados → `0`.
- `leaderStats(tournaments, {format, minCoverage}) -> Row[]`, ordenadas por `topCut` decrescente, com `Row = {leader, participations, participationsBase, topCut, top32, top16, top8, top4, wins, conversion}`:
  - `participations`: soma das contagens normalizadas em todos os torneios do formato;
  - `participationsBase` e `conversion`: só torneios com `coverage >= minCoverage`; `conversion = topCut_nesses ÷ participationsBase` (`null` se a base for 0);
  - `topN`: resultados com `placement <= N`, contados só nos torneios com `tournament_results.length >= N`; se nenhum torneio do formato tiver N resultados → `null`;
  - `wins`: `placement === 1`;
  - exclui torneios com `event_type === 'Total Leader Data'`.
- `consensusList(tournaments, {format, leader}) -> {decks: number, cards: {code, inclusion, avgCopies}[]}`: sobre as decklists disponíveis daquele líder; `inclusion` = fração de listas com a carta; `avgCopies` = média de cópias entre as listas que a usam; ordenado por `inclusion` decrescente.

- [ ] Teste com as fixtures: conversão calculada só no torneio com cobertura ≥ 0,9; torneio com `player_count: null` não quebra; `top32 === null` quando nenhum torneio tem 32 resultados; `"OP09-42 Buggy"` soma junto com `OP09-042`; `consensusList` devolve inclusão 1 para carta presente em todas as listas.
- [ ] Falha → implementar → passa → commit.

### Task 4: Base SQLite

**Arquivos:** criar `src/db.mjs`, `test/db.test.mjs`

**Produz:** `buildDatabase(tournaments, cards, file: string)`: apaga e recria `file` com as tabelas `tournaments(id, name, date, format, event_type, players, rounds, source, coverage)`, `leader_breakdown(tournament_id, leader, count)`, `results(tournament_id, placement, player, leader, leader_raw, deck_url)`, `deck_cards(tournament_id, placement, player, code, qty)`, `cards(code, name, category, colors, image)`, e a view `leader_names` (código → nome, via `cards`).

- [ ] Teste: depois de `buildDatabase` com as fixtures, `SELECT count(*) FROM tournaments` = 3 e `SELECT sum(qty) FROM deck_cards WHERE player='LilyKei'` = 51.
- [ ] Falha → implementar → passa → commit.

### Task 5: Imagens

**Arquivos:** criar `src/images/templates.mjs`, `src/images/render.mjs`, `test/templates.test.mjs`

**Produz:**
- `summaryHtml(t, cardsByCode) -> string`: layout vertical de 1080 px: cabeçalho (nome, data dd/mm/aaaa, formato, jogadores, rodadas, tipo), barras do top cut, barras de participação (top 8 líderes + "Outros"), tabela do Top 8 (lugar, jogador, líder com nome).
- `decksHtml(t, results, cardsByCode) -> string`: até 4 decklists; cada uma com lugar, jogador, nome do líder e grade de cartas (imagem + quantidade).
- `renderTournamentImages(t, cardsByCode, outDir) -> Promise<string[]>`: gera `1-resumo.png`, `2-decks-1a4.png` e `3-decks-5a8.png` (o último só se houver 5º em diante com lista) em `<outDir>/<data>_<nome-sanitizado>/`, com `deviceScaleFactor: 1`, esperando as imagens carregarem.
- `selectForImages(newIds, tournaments, {format, imageMaxAgeDays}, today) -> object[]`: só torneios novos do formato com data até `imageMaxAgeDays` dias atrás.

- [ ] Teste: `summaryHtml` do ChinoizeCup #142 de fixture contém `"ChinoizeCup #142"`, `"01/12/2026"` e o nome do 1º colocado; `decksHtml` contém 4 blocos de deck; `selectForImages` com 441 ids "novos" e datas antigas devolve só os recentes do formato.
- [ ] Falha → implementar → passa → render local de teste (se houver Chromium) → commit.

### Task 6: Ponto de entrada e workflow

**Arquivos:** criar `src/sync.mjs`, `config.json`, `package.json`, `.github/workflows/sync.yml`, `README.md`; atualizar `.gitignore`

**Produz:** `npm run sync` → busca torneios e cartas; se `fetchJson` falhar, sai com código 1 **antes** de gravar qualquer coisa; grava brutos e cartas; reconstrói `data/meta.sqlite`; escreve `data/stats/<formato>.json` (`{generatedAt, format, leaders: Row[], consensus: {<leader>: ...}}` para os líderes com pelo menos 1 top cut); gera as imagens dos selecionados em `out/images/`; escreve `out/new.json` (`[{id, name, date, format, images: string[]}]`) e, no Actions, `new_count` em `$GITHUB_OUTPUT`.

Workflow `sync.yml`: cron + `workflow_dispatch`; `permissions: contents: write`; `concurrency: sync`; checkout → node 24 → `npm ci` → cache do Playwright → `npx playwright install --with-deps chromium` → `npm run sync` → `upload-artifact` de `out/` se `new_count > 0` (retenção de 7 dias) → commit de `data/` como `github-actions[bot]` com a mensagem `dados: N torneio(s) novo(s)` só se houver mudanças.

- [ ] `npm test` passa; `npm run sync` local com as fixtures (`MOCK_DIR=test/fixtures`) gera base, estatísticas e `out/new.json`; commit.

## Verificação final

- [ ] `npm test` verde.
- [ ] Execução manual no Actions: primeira execução importa o histórico, faz commit de `data/` e publica o artifact com as imagens do torneio OP18 mais recente.
- [ ] Segunda execução logo em seguida: 0 torneios novos, sem commit.

# meta-optcg

Acompanha o meta de One Piece TCG a partir dos torneios publicados no [Egman Deck Builder](https://deckbuilder.egmanevents.com), para usar como referência nos treinos.

De hora em hora (8h às 23h, horário de Brasília), o GitHub Actions:

1. busca a lista de torneios e de cartas do site;
2. guarda **só os torneios da edição informada** (obrigatória, sem padrão), cada edição na sua pasta: `data/<EDIÇÃO>/tournaments/<id>.json`;
3. reconstrói a base `data/<EDIÇÃO>/meta.sqlite` e as estatísticas `data/<EDIÇÃO>/stats.json`;
4. gera as imagens dos torneios novos (resumo + decklists do Top 8, em JPEG), disponíveis para download na execução por 7 dias;
5. faz commit dos dados, só quando há novidade.

## Onde estão os dados

| Arquivo | O que tem |
|---|---|
| `data/OP18/tournaments/*.json` | Um arquivo por torneio da edição, exatamente como veio do site |
| `data/OP18/stats.json` | Por líder: participações, Top 32/16/8/4, títulos, conversão e lista consenso |
| `data/OP18/meta.sqlite` | Tudo acima em tabelas (abra com [DB Browser for SQLite](https://sqlitebrowser.org) ou similar) |
| `data/cards.json` | Código, nome, categoria, cor e imagem de cada carta (compartilhado entre edições) |
| `data/oplay/latest.json` | Retrato mais recente do OPlayTCG: líderes, confrontos, decks e análises |

### Como ler as estatísticas

- **participations**: quantas vezes o líder foi jogado (soma de todos os torneios do formato).
- **topCut / top32 / top16 / top8 / top4 / wins**: entradas em cada corte. `topN` conta só torneios que publicaram pelo menos N colocações; `null` = nenhum torneio com esse corte.
- **conversion**: entradas no top ÷ participações, usando **só** torneios em que pelo menos 90% dos jogadores têm líder registrado (`participationsBase` é o denominador).
- **consensus**: para cada carta, `inclusion` = fração das listas do top que a usam; `avgCopies` = média de cópias entre essas listas.

### Consultas úteis no SQLite

```sql
-- Líderes que mais entraram no Top 8 de OP18
SELECT n.name, count(*) AS top8
FROM results r JOIN tournaments t ON t.id = r.tournament_id
JOIN leader_names n ON n.leader = r.leader
WHERE t.format = 'OP18' AND r.placement <= 8
  AND t.event_type IS NOT 'Total Leader Data'
GROUP BY r.leader ORDER BY top8 DESC;

-- Todas as listas de Buggy que ficaram no top
SELECT t.date, t.name, r.placement, r.player, r.deck_url
FROM results r JOIN tournaments t ON t.id = r.tournament_id
WHERE r.leader = 'OP09-042' AND t.format = 'OP18' ORDER BY t.date DESC, r.placement;
```

## Configuração (`config.json`)

| Campo | Padrão | Para que serve |
|---|---|---|
| `minCoverage` | `0.9` | Cobertura mínima de líderes registrados para entrar na conversão |
| `imageMaxAgeDays` | `3` | Só gera imagens de torneios com até N dias |

## Edição (obrigatória)

Não existe edição padrão: ela sempre tem de ser informada, senão a execução falha sem alterar nada.

- **Execuções automáticas (de hora em hora):** crie a variável **`EDICAO`** em **Settings → Secrets and variables → Actions → aba Variables → New repository variable** (ex.: `OP18`; várias separadas por vírgula, ex.: `OP18,OP19`). Para trocar de edição, edite a variável.
- **Execução manual:** **Actions → Sincronizar torneios → Run workflow** pede o campo **Edição** (obrigatório). Vale só para aquela execução.

O nome tem de ser igual ao `?format=` da URL do site (`OP18`, `EB05`, `OP17.5`...). Se não existir nenhum torneio com esse nome, o resumo da execução avisa. Cada edição ganha sua pasta em `data/`.

## Rodar localmente

```bash
npm ci
npm test
FORMAT=OP18 MOCK_DIR=test/fixtures SKIP_IMAGES=1 npm run sync   # sem internet, com dados de teste
FORMAT=OP18 npm run sync                             # contra o site de verdade
```

Precisa de Node.js 22.5 ou mais novo (usa o `node:sqlite` embutido).

## Observações

- O site só publica o top cut (Top 8, 16 ou 32); não há vitórias/derrotas nem classificação completa.
- Se o site bloquear a leitura, a execução falha com "Possível bloqueio" e **não altera** nenhum dado.
- O GitHub pausa agendamentos em repositórios públicos após 60 dias sem commits; os commits de dados mantêm o repositório ativo. Se pausar, reative em **Actions → Sincronizar torneios → Enable workflow**.

## Site

O site (React + Tailwind, pasta `site/`) é publicado no GitHub Pages depois de cada sincronização: **https://carloshximenes.github.io/meta-optcg/**

- **Dashboard:** contadores, último torneio, líderes em destaque, resumo e distribuição do meta, torneios recentes.
- **Torneios:** lista com filtro por tipo e página de cada torneio (top cut, líderes jogados, Top 8/16/32 com as decklists).
- **Líderes:** ranking ordenável (participações, Top 32/16/8/4, títulos, conversão) e página de cada líder com a lista consenso e todas as decklists dele no top, da melhor colocação para baixo. Os cartões da lista consenso mostram a distribuição de cópias quando as decklists disponíveis correspondem aos dados do consenso.
- **Ranked:** rankings de jogadores global e brasileiro com decklists, além de top 20, matriz e confrontos individuais de líderes do simulador. Esses dados não entram nas estatísticas de torneios; o padrão para adicionar dados está em [docs/ranked.md](docs/ranked.md).
- **OPlay:** tier list, resumo e confrontos ilustrados por líder e matriz ordenável dos 12 líderes da fonte, separados do Ranked e dos torneios. A página identifica o formato, os filtros, a atualização na fonte e a data de extração em Brasília. Retratos antigos sem data de extração são identificados como indisponíveis.

O retrato OPlay usa o formato vigente da fonte, Ranked e Top 20%, e substitui o
retrato anterior em `data/oplay/latest.json`. O arquivo preserva os dados
carregados pela fonte, além da tier list e matriz exibidas no momento da coleta.
O build valida o retrato e publica `oplay.json`; alterações em `data/oplay/`
na branch principal também disparam a publicação do site.

O coletor Playwright (`npm run sync:oplay`) requer um navegador gráfico e o
sandbox do Chromium; em servidores sem interface, use
`xvfb-run -a npm run sync:oplay`. Ele aceita o aviso de cookies necessários da
fonte, valida os filtros, compara a tier list e a matriz com os dados da API e
interrompe a execução se algo divergir. `OPLAY_OUTPUT` permite gravar o
resultado em outro caminho. A coleta não publica no GitHub. O acesso
automatizado deve ser autorizado pelo OPlay; bloqueios e desafios não são
contornados.

### Agendamento do OPlay no Coolify

O agendamento não é ativado por padrão. Para configurá-lo:

1. Publique o código na branch usada pelo Coolify e crie no servidor a rede
   Docker interna `meta-optcg-oplay-private` com
   `docker network create --internal meta-optcg-oplay-private`.
   Crie duas aplicações separadas deste repositório com build por Docker Compose:
   o coletor usa `docker-compose.oplay-collector.yml` e o publicador usa
   `docker-compose.oplay.yml`. Nenhuma precisa de domínio ou porta pública.
2. O Compose usa o
   [perfil seccomp oficial do Playwright 1.65.2](third_party/playwright/seccomp_profile.json)
   incluído no repositório. Sua licença e avisos estão na mesma pasta. O coletor
   falha se o sandbox não estiver disponível; não o desative.
3. Crie um token GitHub dedicado, restrito a este repositório, com permissão
   **Contents: read and write**. Configure-o somente como variável de ambiente
   de execução `OPLAY_GITHUB_TOKEN` na aplicação do publicador no Coolify, sem
   disponibilizá-lo durante o build; não o inclua no repositório nem o configure
   como variável compartilhada com o coletor. O `collector` recusa iniciar se
   receber um token não vazio.
4. Na aplicação em execução, crie uma tarefa em **Scheduled Tasks** com o comando
   `flock -n /tmp/oplay-refresh.lock npm run schedule:oplay` no serviço
   `publisher`, timeout de 600 segundos e uma única réplica. Para 02:00 no horário de Brasília, com o
   servidor configurado em UTC, use `0 5 * * *`. Confira o fuso do servidor
   configurado no Coolify e atualize o cron caso o deslocamento de Brasília mude.
5. Execute a tarefa manualmente e confira o histórico e o deploy do GitHub Pages
   antes de confiar no agendamento. No Coolify, configure notificações de
   **Scheduled task failure** e **Resource status changes**. Uma execução
   pulada por não haver contêiner ativo não gera notificação de falha da tarefa;
   monitore também a disponibilidade do servidor.

A rotina consulta a revisão atual do GitHub, coleta, executa `npm test` e
`npm run data` no site e só então publica o arquivo. Ela não publica retrato
mais antigo nem sobrescreve uma atualização concorrente; nessas situações,
falha e precisa ser reexecutada após investigação. O token precisa permanecer
válido e ter permissão de escrita na `main`. O sandbox reduz a exposição do
navegador; o coletor e o publicador usam aplicações e contêineres separados, sem portas
públicas e sem acesso ao socket Docker. Confirme após o deploy que o coletor não
recebeu o token. O isolamento reduz o risco, mas não impede falhas no Docker,
no kernel ou no próprio publicador.

Rodar localmente: `cd site && npm install && npm run dev` (lê os dados de `../data`).

## Próximas etapas

- Envio do resumo e das imagens para o grupo de WhatsApp.

Desenho: `docs/2026-12-01-meta-optcg-design.md` · Plano: `docs/superpowers/plans/2026-12-02-coleta-base-imagens.md`

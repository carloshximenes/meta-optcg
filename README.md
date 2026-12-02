# meta-optcg

Acompanha o meta de One Piece TCG a partir dos torneios publicados no [Egman Deck Builder](https://deckbuilder.egmanevents.com), para usar como referência nos treinos.

De hora em hora (8h às 23h, horário de Brasília), o GitHub Actions:

1. busca a lista de torneios e de cartas do site;
2. guarda cada torneio novo em `data/tournaments/<id>.json` (o histórico completo);
3. reconstrói a base `data/meta.sqlite` e as estatísticas `data/stats/<formato>.json`;
4. gera as imagens dos torneios novos do formato acompanhado (resumo + decklists do Top 8), disponíveis para download na execução por 7 dias;
5. faz commit dos dados, só quando há novidade.

## Onde estão os dados

| Arquivo | O que tem |
|---|---|
| `data/tournaments/*.json` | Um arquivo por torneio, exatamente como veio do site |
| `data/cards.json` | Código, nome, categoria, cor e imagem de cada carta |
| `data/stats/OP18.json` | Por líder: participações, Top 32/16/8/4, títulos, conversão e lista consenso |
| `data/meta.sqlite` | Tudo acima em tabelas (abra com [DB Browser for SQLite](https://sqlitebrowser.org) ou similar) |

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
| `format` | `OP18` | Formato acompanhado (troque quando sair o próximo) |
| `minCoverage` | `0.9` | Cobertura mínima de líderes registrados para entrar na conversão |
| `imageMaxAgeDays` | `3` | Só gera imagens de torneios com até N dias |

## Rodar localmente

```bash
npm ci
npm test
MOCK_DIR=test/fixtures SKIP_IMAGES=1 npm run sync   # sem internet, com dados de teste
npm run sync                                         # contra o site de verdade
```

Precisa de Node.js 22.5 ou mais novo (usa o `node:sqlite` embutido).

## Observações

- O site só publica o top cut (Top 8, 16 ou 32); não há vitórias/derrotas nem classificação completa.
- Se o site bloquear a leitura, a execução falha com "Possível bloqueio" e **não altera** nenhum dado.
- O GitHub pausa agendamentos em repositórios públicos após 60 dias sem commits; os commits de dados mantêm o repositório ativo. Se pausar, reative em **Actions → Sincronizar torneios → Enable workflow**.

## Próximas etapas

- Painel de consulta (estatísticas por líder, lista consenso, evolução semanal).
- Envio do resumo e das imagens para o grupo de WhatsApp.

Desenho: `docs/2026-12-01-meta-optcg-design.md` · Plano: `docs/superpowers/plans/2026-12-02-coleta-base-imagens.md`

# Meta OPTCG — base de torneios + painel + avisos no WhatsApp

**Data:** 01/12/2026 · **Status:** rascunho para aprovação

## 1. Intenção (o porquê)

Um grupo de jogadores está se preparando para um regional de One Piece TCG e quer saber **quais decks estão indo bem** no formato atual (OP18), para usar isso como referência nos treinos. Hoje esses dados estão espalhados, torneio por torneio, no site Egman Deck Builder (`deckbuilder.egmanevents.com`). O objetivo é:

1. **Acumular** os resultados numa base própria, que guarda o histórico e permite cruzar os dados;
2. **Consultar** as estatísticas por líder quando for preciso, num painel web;
3. **Avisar** o grupo no WhatsApp sempre que sair um torneio novo, com um resumo e as listas.

## 2. Objetivos

**Coleta**
- A cada hora, buscar `GET /api/tournaments/optcg`: um único endpoint JSON com todos os torneios (441 hoje, cerca de 9 KB cada).
- Detectar torneios novos pelo `id` e gravá-los na base.
- Na primeira execução, importar todo o histórico disponível (todos os formatos).

**Base (SQLite, versionada no próprio repositório GitHub)**
- `tournaments`: id, nome, data, formato, tipo de evento, nº de jogadores, rodadas, link de origem.
- `leader_breakdown`: contagem de líderes de todos os participantes (para calcular as participações).
- `results`: colocação, jogador, líder (+ líder secundário), cores, link da decklist.
- `deck_cards`: cartas de cada decklist (código, quantidade), extraídas do link `?deck=...`.
- `cards`: código → nome, cor e imagem, vindo de `/api/cards/optcg`.

**Painel web (site estático no GitHub Pages, regerado a cada execução)**
- **Tabela por líder:** participações, Top 32 / Top 16 / Top 8 / Top 4 / campeão e taxa de conversão (vezes no top ÷ participações).
- **Filtros:** formato, período, tipo de evento (oficial grande, oficial pequeno, não oficial).
- **Lista consenso por líder:** para cada carta, % das listas do top que a usam e média de cópias.
- **Listas de referência:** as decklists que ficaram em 1º, 2º e 3º, com link para abrir no deckbuilder.
- **Evolução semanal:** quais líderes estão subindo e caindo.
- **Página por torneio:** os mesmos dados do site, num só lugar.

**Avisos no WhatsApp**
- Para cada torneio novo, enviar 1 mensagem de texto e 3 imagens, que o WhatsApp agrupa num álbum:
  - **Texto:** nome, data, nº de jogadores, Top 8 (jogador → líder), líderes mais jogados e link para o painel.
  - **Imagem 1 (resumo):** gráfico de barras do top cut + barras de participação + tabela do Top 8, em layout vertical para celular.
  - **Imagens 2 e 3:** decklists do 1º ao 4º e do 5º ao 8º (4 listas por imagem, com o nome do jogador e o líder).
- As imagens são geradas a partir dos dados, num layout próprio, em vez de prints da página do site. Ficam mais nítidas, sem anúncios, e não quebram se o visual do site mudar.
- As imagens não são guardadas: são geradas, enviadas e descartadas. Dá para gerar de novo a qualquer momento a partir da base.

**Histórico e backup**
- A base fica no próprio repositório: cada execução que encontra torneios novos faz um commit. O histórico do Git já funciona como backup (menos de 20 MB por ano).

## 3. Fora do escopo (não objetivos)

- Vitórias e derrotas por jogador e dados de matchup: o site não fornece (os campos vêm vazios).
- Classificação completa além do top cut: o site só publica o top cut.
- Comentário escrito por IA nas mensagens: fica para uma v2, se o grupo quiser.
- Telegram: fica para uma v2. O envio é um módulo separado justamente para permitir isso.

## 4. O que tornaria isto um fracasso, mesmo funcionando (anti-objetivos)

- **Inundar o grupo** a ponto de as pessoas silenciarem: daí 1 texto e 3 imagens por torneio, e não 10 imagens.
- **Usar o número pessoal de alguém:** o envio é sempre por um chip dedicado.
- **Perder o histórico:** daí o backup diário.
- **Parar de funcionar sem ninguém perceber:** se a coleta ou o envio falharem 3 vezes seguidas, um alerta vai para o administrador.
- **Mostrar estatísticas enganosas:** toda taxa aparece junto com o denominador (ex.: "6/24"), e as taxas baseadas em dados incompletos são sinalizadas.

## 5. Limitações dos dados (descobertas no site)

- **O tamanho do top cut varia:** a maioria dos torneios publica Top 8 ou Top 16, e só os eventos grandes publicam Top 32. O Top 32 aparece como "n/d" para quem não tem dados e é calculado só sobre os torneios que publicaram esse corte.
- **A contagem de participantes às vezes está incompleta:** em Alicante, só 100 dos 1536 jogadores têm líder registrado. Para cada torneio é calculada a cobertura (líderes registrados ÷ jogadores), e a conversão só usa torneios com cobertura de pelo menos 90%. O valor é ajustável.
- **Algumas decklists faltam:** em Osaka, só 10 das 16 têm lista. A lista consenso usa só as listas disponíveis e mostra quantas foram usadas.
- **As imagens das cartas no site têm a marca d'água "SAMPLE".** Isso não é removível.
- **Cuidado com o site:** no máximo 1 consulta por hora ao endpoint de torneios, e as imagens das cartas ficam em cache local, baixadas uma única vez.

## 6. Abordagens consideradas

**Onde roda**

| Opção | Prós | Contras | Decisão |
|---|---|---|---|
| Tarefa agendada no Claude | Rápido de montar | O ambiente do Claude não acessa o site (bloqueio de rede); dependeria do computador do usuário ligado | ❌ |
| **GitHub Actions** | Gratuito, sem servidor para manter, o histórico fica no próprio repositório | Liga e desliga a cada execução: a sessão do WhatsApp precisa ser salva e restaurada a cada vez (mais frágil) | ✅ **escolhida pelo usuário (por enquanto)** |
| VPS Hostinger (já existe) | Sessão do WhatsApp sempre ligada, painel com senha | É preciso cuidar do servidor | Migração futura possível: o mesmo código roda nos dois |

**Canal de envio**

| Opção | Prós | Contras | Decisão |
|---|---|---|---|
| WhatsApp oficial (Groups API da Meta) | Oficial | Exige Official Business Account (conta verificada com selo) e tem limite de 8 participantes por grupo | ❌ inviável |
| **WhatsApp com número secundário (Baileys)** | Fica onde o grupo já está, sem custo por mensagem, sem limite de membros | Não oficial, com risco baixo de bloqueio; de vez em quando é preciso ler o QR code de novo | ✅ **minha escolha** (usuário sem preferência) |
| Bot de Telegram | Oficial, sem risco, comandos no chat | O grupo teria de usar o Telegram | v2 |

## 7. Decidido pelo usuário

- Conteúdo: gráficos e tabelas do torneio, tabela do Top 8 **e** as decklists do Top 8.
- Base histórica por líder, com participações e entradas no Top 32 / 16 / 8, e as decklists mais usadas, registrada e acessível quando for preciso.
- Roda no GitHub Actions por enquanto. A VPS Hostinger fica como opção futura.
- O grupo de WhatsApp será criado do zero.

## 8. Decisões minhas (para o usuário revisar)

1. **Stack:** Node.js + TypeScript para tudo. O Baileys é Node, e o Playwright (o browser automático que gera as imagens) também. Uma linguagem só simplifica a manutenção.
2. **Base de dados:** SQLite, um arquivo único versionado no repositório, junto com um export em JSON para o painel ler.
3. **Repositório público.** Os dados já são públicos no site. No plano gratuito, os minutos do Actions são ilimitados e o GitHub Pages só funciona em repositório público. Os segredos (sessão do WhatsApp, ID do grupo) ficam nos Secrets do repositório, nunca no código.
4. **Painel:** site estático (HTML + gráficos) publicado no GitHub Pages, acessível por link. Não tem senha, porque páginas estáticas não suportam login. Se no futuro precisar de senha, o mesmo site pode ir para a VPS.
5. **Frequência:** o workflow roda de hora em hora entre 8h e 23h (horário de Brasília) e envia o aviso assim que encontra um torneio novo. O que sair de madrugada vai na primeira execução, às 8h.
6. **Sessão do WhatsApp no Actions:** o número é pareado uma vez no seu computador por um script de configuração, por código de pareamento ou QR. Os arquivos da sessão vão criptografados para os Secrets. Cada execução restaura a sessão, conecta, envia e desconecta. Se a sessão expirar, o workflow falha com um aviso claro de "parear de novo".
7. **Acesso do Actions ao site:** o site usa Cloudflare, que às vezes bloqueia servidores de datacenter. O primeiro passo do plano testa isso. Se for bloqueado, a coleta passa para a VPS e só ela muda.
8. **Manter o agendamento vivo:** o GitHub desativa agendamentos em repositórios públicos depois de 60 dias sem atividade. Os commits de dados novos mantêm o repositório ativo. Se houver um período sem torneios, um commit mensal de manutenção cobre isso.
9. **Quais torneios avisam:** todos os do formato atual (OP18), de todos os tipos. O formato acompanhado é configurável e muda quando sair o OP19.
10. **Vários torneios no mesmo horário:** cada torneio tem seu próprio texto e álbum, sem juntar num só.
11. **Imagens:** 1080 px de largura, geradas a partir de templates HTML pelo Playwright. As imagens das cartas ficam no cache do Actions, para não serem baixadas de novo a cada execução.
12. **Portabilidade:** coleta, base, imagens e envio são módulos separados, com um único ponto de entrada (`npm run sync`). Migrar para a VPS é só agendar o mesmo comando lá.

## 9. O que fica para quem construir

- Layout visual exato das imagens e do painel, seguindo os exemplos aprovados.
- Estrutura do código e testes.
- Mapear o código do líder (ex.: `OP09-042`) para nome e cor usando `/api/cards/optcg`.

## 10. O que o usuário precisa providenciar

- Um chip pré-pago dedicado para o WhatsApp, instalado num celular, que cria o grupo e convida as pessoas.
- Rodar uma vez, no seu computador, o script de pareamento do WhatsApp (com o passo a passo).
- Uma conta GitHub. Eu preparo o código; você cria o repositório e adiciona os Secrets (com o passo a passo).

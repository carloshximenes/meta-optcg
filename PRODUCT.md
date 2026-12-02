# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primário:** o grupo de jogadores de One Piece TCG que o dono leva aos torneios regionais. Eles usam o site para decidir o que jogar e o que treinar contra, e para consultar listas. O uso é principalmente **no celular**: em casa, na preparação, e **no próprio evento, entre rodadas**, com pouco tempo e sinal instável.
- **Secundário:** a comunidade de jogadores com quem o link for compartilhado.

## Product Purpose

Compilar, edição por edição (hoje OP18), os torneios publicados no Egman Deck Builder e mostrar **o que está topando**: quais líderes chegam ao top cut, com que frequência convertem participação em top, quais cartas formam o núcleo de cada líder e as decklists de referência por colocação. Sucesso = um jogador descobre em segundos, no celular, quais líderes estão em alta e como cada um é montado.

## Positioning

Não é mais um agregador de resultados: a análise é feita para preparar um time para regionais. A conversão só usa torneios com pelo menos 90% dos líderes registrados e mostra a base; a lista consenso separa Núcleo / Frequentes / Opções; as decklists aparecem agrupadas como no deckbuilder, com curva de custo, cores, tipos e counter.

## Operating Context

- Dados coletados de hora em hora por GitHub Actions a partir de `deckbuilder.egmanevents.com` (API pública) e versionados no repositório (`data/<EDIÇÃO>/`).
- Site estático (React + Tailwind, pasta `site/`) publicado no GitHub Pages após cada sincronização.
- A edição acompanhada é obrigatória (variável `EDICAO` ou campo ao rodar); não existe edição padrão.
- Imagens das cartas vêm de `img.egmanevents.com` (com marca d'água "SAMPLE").

## Capabilities and Constraints

- Por edição: lista de torneios, página de torneio (top cut, líderes jogados, Top N com decklists), ranking de líderes (participações, Top 32/16/8/4, títulos, conversão) e página do líder (consenso, resultados por colocação).
- O site só tem o que o Egman publica: top cut (8, 16 ou 32), sem vitórias/derrotas nem classificação completa; algumas listas e contagens de participantes faltam.
- Idioma da interface: português do Brasil; termos do jogo podem ficar em inglês quando é assim que os jogadores falam (top cut, Stages, counter).
- **Prioridade que nunca pode ficar escondida:** ver o que está topando (ranking de líderes e conversão).

## Brand Commitments

- Design system de referência (definido pelo dono em 02/12/2026): OPlayTCG (oplaytcg.com) e ChinoizeCupStats (chinoizecupstats.com). Tema escuro azul-marinho, superfícies arredondadas com borda suave, acento ciano, arte das cartas em destaque, barra de abas inferior no celular. Seguir essa convenção da categoria no nível de acabamento dessas duas referências.

- Nome: **Meta OPTCG** (confirmado; sem marca de time).

## Evidence on Hand

- Dados reais de torneios OP18 em `data/OP18/` e cartas em `data/cards.json`.
- Não há depoimentos, números de uso ou parcerias; não inventar.

## Product Principles

1. **O que está topando vem primeiro.** Toda tela de entrada responde "quais líderes estão chegando ao top" sem rolagem.
2. **Celular no evento é o caso de referência.** Pouco tempo, uma mão, sinal ruim: o essencial cabe na tela e funciona com dados guardados.
3. **Números honestos.** Mostrar a base, marcar amostras pequenas e nunca sugerir mais certeza do que os dados têm.
4. **Do líder à lista em poucos toques.** Ranking → líder → consenso e decklists, sem perder o lugar ao voltar.

## Accessibility & Inclusion

- Uso em ambientes com luz ruim e telas pequenas: contraste AA e texto mínimo de 12px.
- Controles com alvo de toque de pelo menos 44px.

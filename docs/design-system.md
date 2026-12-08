# Design system (padrão OPlayTCG)

O Meta OPTCG replica os componentes da página de meta-stats do [OPlayTCG](https://oplaytcg.com/en/meta-stats?scope=top20&dias=formato): formas, tamanhos, espaçamentos e comportamento. Só as **cores** continuam as do Meta OPTCG. A tipografia está em [typography.md](./typography.md).

As classes ficam no objeto `ds`, em [`site/src/ui.jsx`](../site/src/ui.jsx). O componente `Block` monta as seções com rótulo. Use sempre `ds` em vez de repetir classes. O teste `design system replica os componentes do OPlay com as cores do site`, em [`test/leader-charts.test.mjs`](../test/leader-charts.test.mjs), garante o padrão.

## Equivalência de cores

| OPlay | Meta OPTCG |
| --- | --- |
| `--bg` | `paper` |
| `--surface` | `sheet` |
| `--surface-2` | `sheet-2` |
| `--line` | `line` |
| `--text` | `ink` |
| `--text-muted` | `ink-2` |
| `--text-faint` | `ink-3` |
| `--accent` | `accent` |

## Largura

Cabeçalho, conteúdo e rodapé usam `mx-auto max-w-[1452px]`, a mesma largura máxima do OPlay, para caber a matriz e as tabelas largas.

## Raios

- `rounded-box` (10 px, token `--radius-box`): cartões, painéis, tabelas, campos, seletores e a parte de cima das abas.
- `rounded-full`: botões, chips e controles segmentados.
- `rounded-lg` (8 px): miniaturas de líder.
- `rounded-md` (6 px): imagens de carta, como no OPlay.
- Não use `rounded-xl`.

## Componentes

| Componente | Classe | Medida do OPlay | Uso |
| --- | --- | --- | --- |
| Botão com contorno | `ds.buttonOutline` | 26 px, `rounded-full`, borda e texto no tom de destaque, 11 px/500; ao passar o mouse, fundo no tom de destaque | “Exibir todos (93)”, “Ver lista”, “Tentar de novo” |
| Botão neutro | `ds.buttonGhost` | Mesma forma, borda `line` e texto `ink-2` | “Fechar lista”, “Favoritar”, “Lista consenso” |
| Controle segmentado | `ds.segmented` + `ds.segment(on)` | Contorno `rounded-full` com `p-0.5`; itens de 28 px (36 px no celular), 12 px; o ativo tem fundo no tom de destaque, sem borda | Tipo de torneio, ordenação da matriz e da tabela de líderes |
| Abas | `Tabs` | `ds.tabList` + `ds.tab(on)`; 41 px, `rounded-t-box`, 14 px; a aba ativa tem borda, fundo `sheet` e se funde à linha de baixo; não há sublinhado | OPlay e Ranked |
| Chip de filtro | `ds.chip(on)` | 26 px, `rounded-full`, 11 px; o ativo tem borda no tom de destaque e fundo a 12%; clicar de novo remove o filtro | Favoráveis / Equilibrados / Desfavoráveis |
| Cartão | `ds.card` / `Panel` | `rounded-box`, borda `line`, fundo `sheet` | Resumos, decks e definições |
| Cartão de estatística | `Figure` | Cartão com rótulo, valor e detalhe opcional; a cor do valor pode indicar a taxa de vitória | Resumos de líderes nos torneios, OPlay e Ranked |
| Controle | `ds.control` | Cartão com borda no tom de destaque ao passar o mouse | Seletor de líder, de edição e do Ranked |
| Seção | `Block` / `ds.sectionHead` + `ds.sectionTitle` | Barra de destaque de 4×14 px, título de 12 px/600 em maiúsculas, espaçamento de 0.08em, seta, linha inferior e `pb-1.5`; 32 px entre seções; recolhível | Confrontos, Cartas nos decks, Mão inicial, Decks populares, Curva mais comum, Como ler os números |

O seletor de líder compartilhado permite buscar por nome ou código, agrupa as opções por edição e ordena por série (OP, EB, ST e P) e código decrescente dentro de cada série.

### Seções

Cada seção é um acordeão, aberto por padrão. O rótulo fica dentro de um `h3` e é um botão com `aria-expanded` e `aria-controls`: barra de destaque, título em maiúsculas e uma seta que gira quando aberta. Ao recolher, o conteúdo recebe `hidden`. O texto auxiliar vai à direita do rótulo, em `text-meta text-ink-3`; omita-o quando o título já for longo, para não apertar o celular.

```jsx
<Block title="Confrontos" aside="Resultados contra cada oponente">
  …
</Block>
<Block title="Notas" defaultOpen={false}>…</Block>
```

Use `<details>` apenas para conteúdo opcional fora dessas seções, como “Como ler os números” ou o seletor de líder. Nesse caso, o `summary` usa `ds.sectionTitle`, não um cartão cinza.

### Cartas

Quando o texto citar uma carta, mostre a imagem dela (`CardArt` em `ui.jsx`, com `cardImage` e `alt` igual ao nome). Se a imagem falhar, o nome aparece no lugar. Layouts seguidos do OPlay:

As cartas completas usam `CardZoom`: no desktop, passar o mouse mostra uma prévia; em qualquer dispositivo, clicar ou ativar pelo teclado abre a imagem em um modal. As miniaturas de líderes preservam a navegação existente.

- **Cartas nos decks:** grade de 3 / 4 / 7 colunas; cartão `rounded-box` com a arte em largura total, faixa `bg-black/65` sobre a arte com o percentual (14 px, branco) e “dos decks”; abaixo, nome e código em 11 px e quatro barras de cópias (1–4), com a mais comum em `bg-accent`.
- **Mão inicial:** duas caixas `rounded-box border-[1.5px]`, verde (“Mantidas ou buscadas”) e vermelha (“Devolvidas no mulligan”), com a borda a 55% e o fundo a 7%; cada carta mostra o percentual após o mulligan e a variação em pontos, colorida.
- **Decks populares:** miniaturas `w-12` em `flex-wrap`, com o selo de quantidade `bg-sheet-2 ring-1 ring-line` no canto inferior direito.
- **Curva mais comum:** grade com turnos nas colunas e linhas 1º / 2º; cada célula lista as cartas jogadas, com o percentual sobre a arte; “Sem jogada” é um contorno tracejado.

### Matriz de confrontos

`LeaderTable`, em [`site/src/leader-table.jsx`](../site/src/leader-table.jsx), é a tabela compartilhada pela tier list do OPlay, pelo Top 10 do Ranked e pela tabela de Líderes. Células alinhadas à esquerda, posição simples com coluna de 76 px, líder com miniatura, cores e código, taxas em verde/vermelho (`rateText`, margem de 2 pontos sobre 50%) e linhas de grupo opcionais. Em Líderes, os cabeçalhos mantêm a ordenação, os nomes levam aos detalhes e os favoritos são identificados; no celular, permanece a lista compacta.

`MatchupMatrix`, em [`site/src/matchup-matrix.jsx`](../site/src/matchup-matrix.jsx), é o único componente de matriz: o OPlay (`OplayMatchupsPanel`) e o Ranked usam o mesmo. Ele segue a matriz do OPlay:

- **Tabela:** `border-separate border-spacing-[2px]`; células `min-w-[90px] rounded-md py-[9px]` com a taxa (22 px, negrito), o bloco 1º / 2º (rótulo 10 px, valor 12 px, entre bordas a 8%) e as partidas (11 px).
- **Líderes:** só a miniatura (`LeaderThumb h-12 w-12`) com o código embaixo, como no Ranked; o nome fica em `sr-only` e `title`. A primeira coluna é fixa ao rolar, sem cantos arredondados e com sombra sólida `bg-sheet` cobrindo o espaço entre células, para que os valores não apareçam por trás.
- **Cores:** fundo `color-mix` do verde `#34d399` ou vermelho `#fb7185` com `sheet-2`, em 13 / 24 / 34% nas faixas 35, 42, 47, 53, 58 e 65%; de 47% a 53% é neutro (`ink` a 10%); menos de 20 partidas fica sem cor e com o número apagado.
- **Mesmo líder:** mostra **50%**, fundo hachurado e a divisão de 1º / 2º; nunca “Mirror” ou “Espelho”.
- **Contra o top N:** última coluna com `border-l-2`, taxa colorida, barra de desvio a partir de 50% e partidas; usa o valor da fonte (“vs top 12”) e, sem ele, soma os confrontos sem o espelho.
- **Sem divisão 1º / 2º (Ranked):** a célula mostra só a taxa, centralizada; `*` marca o valor calculado do confronto inverso e `?` a falta de dados, ambos explicados na legenda.
- **Canto:** “Opp →” e “↓ Líder”.
- **Legenda:** cartão no topo com “Como ler uma célula”, “Escala de cores” e “Células especiais”; no celular vira o botão “Como ler a matriz”.

### Botões

```jsx
<button className={ds.buttonOutline}>Exibir todos (93)</button>
<button className={ds.buttonGhost}>Fechar lista</button>
```

- A contagem fica no próprio rótulo.
- O estado ligado de um botão neutro (por exemplo, “Nos favoritos”) usa o contorno com fundo no tom de destaque.
- Links de texto continuam em `text-accent` e são sublinhados ao passar o mouse.

### Controles de escolha

- Uma escolha entre opções fixas usa o **controle segmentado**.
- Um filtro que pode ficar sem nada marcado usa **chips**, sem chip “Todos”.
- Ambos usam `aria-pressed`. As abas usam `role="tab"` e as setas do teclado.

## Exceções do Meta OPTCG

- Barra de navegação inferior no celular e cabeçalho com seletor de edição.
- Miniatura do líder e bolinhas de cor ao lado do nome sempre que um líder for citado.
- Cores de vitória do OPlay (verde acima, vermelho abaixo da faixa neutra), com a paleta do site.

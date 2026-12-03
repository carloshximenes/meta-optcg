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

## Raios

- `rounded-box` (10 px, token `--radius-box`): cartões, painéis, tabelas, campos, seletores e a parte de cima das abas.
- `rounded-full`: botões, chips e controles segmentados.
- `rounded-lg` (8 px): miniaturas e imagens de carta.
- Não use `rounded-xl`.

## Componentes

| Componente | Classe | Medida do OPlay | Uso |
| --- | --- | --- | --- |
| Botão com contorno | `ds.buttonOutline` | 26 px, `rounded-full`, borda e texto no tom de destaque, 11 px/500; ao passar o mouse, fundo no tom de destaque | “Exibir todos (93)”, “Ver lista”, “Tentar de novo” |
| Botão neutro | `ds.buttonGhost` | Mesma forma, borda `line` e texto `ink-2` | “Fechar lista”, “Favoritar”, “Lista consenso” |
| Controle segmentado | `ds.segmented` + `ds.segment(on)` | Contorno `rounded-full` com `p-0.5`; itens de 28 px (36 px no celular), 12 px; o ativo tem fundo no tom de destaque, sem borda | Tipo de torneio, ordenação da matriz e da tabela de líderes |
| Abas | `ds.tabList` + `ds.tab(on)` | 41 px, `rounded-t-box`, 14 px; a aba ativa tem borda, fundo `sheet` e se funde à linha de baixo; não há sublinhado | Tier list / Por líder / Confrontos |
| Chip de filtro | `ds.chip(on)` | 26 px, `rounded-full`, 11 px; o ativo tem borda no tom de destaque e fundo a 12%; clicar de novo remove o filtro | Favoráveis / Equilibrados / Desfavoráveis |
| Cartão | `ds.card` | `rounded-box`, borda `line`, fundo `sheet` | Resumos, decks e definições |
| Controle | `ds.control` | Cartão com borda no tom de destaque ao passar o mouse | Seletor de líder, de edição e do Ranked |
| Seção | `Block` / `ds.sectionHead` + `ds.sectionTitle` | Título de 12 px/600 em maiúsculas, espaçamento de 0.08em, linha inferior e `pb-1.5`; 32 px entre seções | Confrontos, Cartas nos decks, Mão inicial, Decks populares, Curva mais comum, Como ler os números |

### Seções

O OPlay não esconde o conteúdo do líder em blocos recolhíveis: cada seção fica aberta, com um rótulo pequeno em maiúsculas e uma linha embaixo. O texto auxiliar vai à direita do rótulo, em `text-meta text-ink-3`.

```jsx
<Block title="Confrontos" aside="Resultados contra cada oponente">
  …
</Block>
```

Use `<details>` apenas quando o conteúdo for opcional, como “Como ler os números” ou o seletor de líder. Nesse caso, o `summary` usa `ds.sectionTitle`, não um cartão cinza.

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

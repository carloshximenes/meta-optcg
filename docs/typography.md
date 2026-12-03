# Tipografia

O Meta OPTCG usa a mesma tipografia do [OPlayTCG](https://oplaytcg.com/en/meta-stats), medida diretamente nas páginas do site em dezembro de 2026. Essa escala já é comprovada em telas densas de estatísticas e continua legível no celular.

Os tokens ficam em [`site/src/index.css`](../site/src/index.css). O teste `tipografia usa as famílias abertas do OPlay e somente tokens nomeados de tamanho`, em [`test/leader-charts.test.mjs`](../test/leader-charts.test.mjs), falha se algum componente voltar a usar tamanhos fora da escala.

## Famílias

| Papel | Família no site | Equivalente no OPlay | Origem e licença |
| --- | --- | --- | --- |
| Texto, controles e tabelas | `Mona Sans Variable` (`font-sans`) | `Mona Sans` | GitHub, OFL 1.1, via `@fontsource-variable/mona-sans` |
| Títulos e números de destaque | `Hubot Sans Variable` com algarismos da Mona Sans (`font-display`) | `OPlay Display` | GitHub, OFL 1.1, via `@fontsource-variable/hubot-sans` |

A `OPlay Display` é Hubot Sans com os algarismos (U+30–39) da Mona Sans. O site reproduz essa combinação com as fontes abertas originais: a família `Display Digits` declara somente os algarismos da Mona Sans, e a pilha `font-display` cai na Hubot Sans para todo o resto. Nenhum arquivo do OPlay é copiado ou carregado.

- `font-display` aplica largura de 125% e peso 800, como no OPlay. Não há espaçamento entre letras nem caixa alta. A única exceção são os rótulos de seção (`ds.sectionTitle`): 12 px, peso 600, maiúsculas e espaçamento de 0.08em, como no OPlay.
- O `body` usa 16 px/1.5, peso 400 e `font-feature-settings: "palt"`.
- As fontes são empacotadas no build. O site não carrega fontes de CDN, para continuar funcionando sem internet.
- O OPlay também carrega a M PLUS 2 para japonês. O site é em português, então ela não foi incluída.

## Escala

Os tamanhos padrão do Tailwind (`text-xs`, `text-sm`, `text-lg` e outros) estão desligados com `--text-*: initial`. Use apenas os tokens abaixo.

| Classe | Tamanho | Entrelinha | Peso de uso | Uso no OPlay | Uso no Meta OPTCG |
| --- | --- | --- | --- | --- | --- |
| `text-micro` | 9 px | 1.2 | 500–700 | Selos minúsculos | Reservado para selos |
| `text-tiny` | 10 px | 1.1 | 500–600 | Botões “i”, “No play” | Tipo de evento, mês da data |
| `text-meta` | 11 px | 1.5 | 500 | Metadados, nomes em listas, chips, ajuda | Códigos, legendas, chips, contagens, ajuda, abas do celular |
| `text-label` | 12 px | 1.333 | 500–600 | Cabeçalhos de tabela, controles segmentados, H3 | Cabeçalhos de tabela, rótulos de campos, seletor de edição, grupos de cartas |
| `text-data` | 13 px | 1.5 | 400–600 | Porcentagens, rodapé | Células de tabela, linhas de dados, rodapé |
| `text-ui` | 14 px | 1.429 | 500–600 | Abas, botões, H4 | Navegação, abas, botões e links de ação |
| `text-lead` | 15 px | 1.5 | 400 | Introdução no celular, links | Texto introdutório abaixo do H1, prosa longa |
| `text-input` | 16 px | 1.5 | 400 | Corpo | Campos de busca, sem zoom no iPhone |
| `text-rank` | 17 px | 1 | 800 | “1st/2nd” em display | Posição, dia da data, numerais de colocação |
| `text-intro` | 19 px | 1.5 | 400 | Introdução no desktop | Reservado para introduções no desktop |
| `text-title` | 20 px | 1.4 | 800 | H2 em display | Títulos de seção |
| `text-figure` | 22 px | 1 | 800 | Número em destaque | Porcentagens e números de destaque |
| `text-display` | 26 px | 1.1 | 800 | H1 no celular, total de partidas | H1 no celular, logotipo |
| `text-hero` | 41 px | 1.1 | 800 | H1 no desktop | H1 a partir de 640 px (`sm:text-hero`) |

## Combinações recomendadas

```jsx
<h1 className="font-display text-display sm:text-hero">Líderes</h1>
<p className="mt-1.5 text-lead text-ink-2">Texto introdutório.</p>
<h2 className="font-display text-title">Mais jogados</h2>
<span className="font-display text-figure tabular-nums">22%</span>
<button className={ds.buttonOutline}>Ver lista</button>
<th className="text-label font-medium text-ink-2">Partidas</th>
<td className="text-data tabular-nums">53,4%</td>
<span className="text-meta text-ink-3">OP09-042</span>
<button className={ds.chip(false)}>Favoráveis</button>
<h3 className={ds.sectionTitle}>Confrontos</h3>
```

## Regras

- Números que o jogador procura usam `font-display` com `tabular-nums`. Números dentro de tabelas usam `text-data` com `tabular-nums`.
- `text-meta` (11 px) é o menor tamanho para texto de leitura. `text-tiny` e `text-micro` ficam restritos a selos e abreviações.
- Campos de texto usam `text-input` (16 px) para o iPhone não ampliar a tela ao focar.
- Cores continuam as do Meta OPTCG (`ink`, `ink-2`, `ink-3`, verde e vermelho nas taxas). Apenas a tipografia segue o OPlay.
- Para um novo tamanho, adicione um token em `index.css` e uma linha nesta tabela, em vez de usar `text-[Npx]`.
- Os componentes (botões, abas, chips e seções) estão em [design-system.md](./design-system.md).

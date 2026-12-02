# Barras dos gráficos de líderes

## Status

Direção visual aprovada pelo usuário. A implementação das imagens depende da renovação do certificado TLS do CDN Nova Era.

## Objetivo

Deixar claro que cada barra representa a participação do líder sobre a base total do gráfico, e não uma comparação reescalada contra o maior líder. Identificar cada linha com a arte e o código da carta, sem tratar as duas cores de um líder como segmentos de valores diferentes.

## Escopo

Aplicar o mesmo comportamento a todas as barras associadas a líderes:

- ranking de Top Cut e favoritos na página Meta;
- lista “Mais jogados”;
- gráficos “Líderes no top” e “Líderes jogados” no detalhe de torneio;
- barras da listagem de líderes, inclusive quando ordenada ou filtrada.

Medidores que não representam líderes, como a curva de custo do deck, permanecem inalterados.

## Apresentação

- Manter o tema e a estrutura atuais dos painéis, com os gráficos lado a lado em telas largas e empilhados em telas estreitas.
- Exibir uma miniatura quadrada de 44 px ao lado do bloco do líder. O nome fica na primeira linha e o código da carta logo abaixo; contagem e percentual ficam alinhados à direita.
- Colocar a barra abaixo da identificação e dos valores, sobre uma trilha que representa 100% da base.
- Líderes de duas cores usam um único preenchimento com gradiente contínuo da primeira cor para a segunda. Líderes de uma cor mantêm preenchimento sólido.
- “Outros” usa o fallback neutro existente; líderes sem imagem preservam o fallback com as cores do líder. “Outros” não recebe código de carta.
- Não impor largura mínima que faça valores pequenos parecerem maiores que a proporção real. A largura corresponde ao valor dividido pela base, limitada ao intervalo de 0% a 100%.

## Bases de comparação

Cada gráfico recebe explicitamente a base que também contextualiza seus números:

| Gráfico/métrica | Base da barra |
|---|---|
| Líderes no Top do torneio | Total de resultados Top exibido no gráfico |
| Líderes jogados no torneio | Total de jogadores registrados usado pelo gráfico |
| Top Cut na página Meta e nos favoritos | Soma de Top Cut de todos os líderes no conjunto filtrado por tipo de torneio |
| Mais jogados | Total de participações usado para calcular as shares |
| Métricas absolutas na listagem de líderes (Top Cut, Top 8, títulos, participações, Top 32, Top 16 e Top 4) | Soma da mesma métrica de todos os líderes da edição, sem recalcular a base pela busca ou favoritos |
| Conversão na listagem de líderes | 100% (valor de conversão como fração de 1) |

Assim, 2 de 8 ocupa 25% da trilha e 11 de 81 ocupa aproximadamente 13,6%. Percentuais textuais existentes continuam visíveis e baseados nos mesmos números.

## Imagens

Usar o padrão indicado pelo usuário para as miniaturas:

`https://cdn-novaera.lotusbr.com.br/images/leaders/squares/{codigo}.webp`

O exemplo informado foi `OP17-039.webp`. O certificado do host estava expirado em 23/11/2026 quando verificado, e o acesso por HTTP expirou sem resposta. Portanto, não implementar o carregamento por esse host até o HTTPS estar válido; não contornar TLS nem usar HTTP em páginas HTTPS. O EGMAN foi usado somente nas imagens demonstrativas do mockup.

Quando o host estiver válido, manter o fallback de miniatura para imagens ausentes ou falhas de carregamento, sem exibir ícone de imagem quebrada.

## Implementação prevista

Atualizar o medidor compartilhado apenas nas chamadas de gráficos de líderes, passando bases explícitas e usando gradiente contínuo para duas cores. Ajustar as linhas de líderes para incluir a miniatura e mover o código diretamente abaixo do nome. Não alterar medidores fora desse escopo.

## Verificação

- Confirmar larguras proporcionais de 25% para 2/8, 12,5% para 1/8 e aproximadamente 13,6% para 11/81.
- Confirmar gradiente contínuo em duas cores, preenchimento sólido em uma cor e trilha vazia para zero.
- Confirmar que busca e favoritos não alteram a base dos medidores na listagem.
- Confirmar fallback sem imagem e para “Outros”.
- Revisar a página de torneio e a listagem de líderes em telas estreitas e largas.
- Executar os testes existentes do site e a verificação de build correspondente.

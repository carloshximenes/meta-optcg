# Dados Ranked do simulador

Os levantamentos Ranked são independentes dos torneios e das estatísticas do
Egman. Não devem alterar participações, conversões em top, títulos, listas ou
qualquer outro indicador de torneios.

## Ao receber novas imagens

1. Identifique o formato e a data do levantamento. Se houver dúvida, pergunte
   ao usuário; não deduza informações ausentes.
2. Identifique os líderes pelas imagens e pelos códigos das cartas. Pergunte ao
   usuário se não for possível identificar algum líder com segurança.
3. Transcreva os dez líderes do ranking e toda a matriz de confrontos visível.
   Confira os números com as imagens; não invente valores ou confrontos ausentes.
4. Registre um arquivo JSON em `data/ranked/<FORMATO>/<AAAA-MM-DD>.json`.
   Não sobrescreva levantamentos de outras datas.
5. Execute os testes e o build do site. O build publica os levantamentos
   separadamente dos dados de torneios.

## Formato do JSON

Cada arquivo representa um levantamento e contém:

- `format`: formato, por exemplo `OP18`.
- `date`: data do levantamento em `AAAA-MM-DD`.
- `source`: identificação da fonte apresentada nas imagens.
- `ranking`: lista ordenada de objetos com `rank`, `leader`, `matches`, `wins`,
  `losses`, `rating` e `winRate`.
- `matchups.columns`: códigos dos líderes das colunas, na ordem da imagem.
- `matchups.rows`: lista de objetos com `leader` e `winRates`; cada posição de
  `winRates` corresponde à coluna na mesma posição.

Use códigos de cartas como identificadores de líderes. Percentuais são números
de 0 a 100, não frações; por exemplo, `53.4` representa 53,4%. Na matriz, cada
percentual é a taxa de vitória do líder da **linha** contra o líder da coluna.
Use `null` para um valor que não esteja disponível. Preserve no JSON a matriz
original, sem calcular complementos nem supor que as listas de linhas e colunas
sejam iguais.

## Apresentação dos confrontos

O site mostra os mesmos líderes nas duas direções, na mesma ordem: primeiro os
líderes das colunas originais e depois os líderes presentes somente nas linhas,
na ordem em que aparecem. Para cada confronto:

- Confrontos de um líder contra ele mesmo são exibidos como 50% por padrão,
  mesmo que a imagem não contenha esse valor ou informe outro.
- Para líderes diferentes, um valor presente na imagem tem prioridade e é
  exibido sem alteração.
- Se não houver valor direto, mas houver valor para o confronto inverso, o site
  mostra `100% - valor inverso`, arredondado a uma casa decimal, com um
  asterisco e uma legenda que o identificam como calculado.
- Sem valor direto ou inverso entre líderes diferentes, o site mostra `?`.
  Nenhum valor é acrescentado ao JSON original.

O cálculo do complemento foi autorizado pelo usuário e pressupõe taxas
complementares; valores informados em ambas as direções entre líderes diferentes
nunca são substituídos, mesmo que o arredondamento faça seus totais diferirem de
100%.

O site deve permitir selecionar levantamentos por formato e data, exibindo por
padrão o de data mais recente. Um envio posterior com data anterior permanece
no histórico e não se torna o atual.

## Levantamento inicial

As imagens fornecidas identificam o formato OP18 e a data de 26 de novembro de
2026, cujo ano foi confirmado pelo usuário. O ranking contém dez líderes; a
matriz fornecida contém 11 linhas e 12 colunas. Esses conjuntos não são
idênticos e devem ser preservados no JSON; a apresentação alinha os 13 líderes
e só calcula confrontos quando há um valor inverso disponível.

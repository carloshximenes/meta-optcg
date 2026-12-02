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
Use `null` para um valor que não esteja disponível; não calcule o complemento
nem suponha que as listas de linhas e colunas sejam iguais.

O site deve permitir selecionar levantamentos por formato e data, exibindo por
padrão o de data mais recente. Um envio posterior com data anterior permanece
no histórico e não se torna o atual.

## Levantamento inicial

As imagens fornecidas identificam o formato OP18 e a data de 26 de novembro de
2026, cujo ano foi confirmado pelo usuário. O ranking contém dez líderes; a
matriz fornecida contém 11 linhas e 12 colunas. Esses conjuntos não são
idênticos e devem ser preservados sem completar confrontos ausentes.

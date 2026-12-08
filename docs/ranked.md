# Dados Ranked do simulador

Os levantamentos Ranked são independentes dos torneios e das estatísticas do
Egman. Não devem alterar participações, conversões em top, títulos, listas ou
qualquer outro indicador de torneios.

## Dados do TCG Matchmaking

O arquivo `data/ranked/matchups_lw.json` contém o levantamento fornecido do
endpoint de confrontos do TCG Matchmaking. O build valida e publica seus dados
em `ranked.json`; não há coleta automática. Para atualizar, substitua esse
arquivo por uma nova extração no mesmo formato e execute os testes e o build.
O arquivo publicado fica acessível aos visitantes do site.

A data e a hora apresentadas são as de extração, no horário de Brasília, não
uma afirmação sobre as datas exatas das partidas. O formato é o informado pela
fonte. O site mostra os 20 líderes mais
jogados no ranking e na matriz e oferece uma consulta individual a todos os
líderes. Top 20 Líderes, confrontos e consulta por líder têm abas próprias. Cada lista
individual permite expandir todos os confrontos, inclusive
adversários que não estão na lista de líderes.
Entradas com prefixo de quantidade, como `4xOP18-079`, são omitidas do
simulador e dos confrontos individuais; o arquivo original e os totais
informados pela fonte não são alterados.

As taxas e amostras de primeiro e segundo por confronto vêm da fonte. As
amostras agregadas de cada líder são somadas e suas taxas são médias ponderadas
das taxas por confronto, já arredondadas pela fonte; portanto são aproximadas.
As amostras podem ser menores que o total de partidas, e taxas ausentes aparecem
como `—`. A matriz não preenche confrontos ausentes com valores calculados.
O JSON de confrontos não fornece rating. Mantém-se apenas o arquivo mais recente
de cada tipo; não há histórico nem seletor de formato e data.

### Ranking de jogadores

O arquivo `data/ranked/leaderboard_standard.json` contém rankings
separados dos 100 primeiros jogadores no mundo e dos 20 primeiros no Brasil, com líderes e
decklists fornecidas pela fonte. O build valida o arquivo, publica-o em
`ranked-leaderboard.json` e inclui os metadados disponíveis das cartas usadas.
O arquivo publicado, inclusive nomes de jogadores e decklists, fica acessível
aos visitantes do site.

As datas dos rankings global e brasileiro são independentes entre si e da data
dos confrontos. O rating,
as posições e as partidas exibidas pertencem ao ranking de jogadores; não são
estatísticas do ranking de líderes. Cada deck informa suas próprias partidas e
data da última utilização. Os detalhes agrupam listas e estatísticas por líder,
distinguindo as partidas do líder das partidas de cada lista; líderes sem lista e
listas sem estatísticas permanecem visíveis. A lista estruturada de cartas não inclui o líder,
que é apresentado separadamente a partir do código informado pela fonte. As
decklists mostram a mesma curva de custo, cores, tipos e counters das listas de
torneios, sem contar o líder nessas estatísticas, e usam os mesmos controles
para abrir listas individualmente ou todas de uma vez.

Os países conhecidos são mostrados por bandeiras locais, com o nome acessível.
Quando a fonte informa um país não reconhecido, seu nome é preservado em texto;
países não informados aparecem como `—`.
Para atualizar a Ranked, colete os dois rankings, suas decklists e os confrontos
na mesma operação. Substitua ambos os arquivos somente quando toda a coleta
estiver completa, preservando a data real de extração de cada fonte; mantenha
apenas o levantamento mais recente e execute os testes e o build.
Alterações em `data/ranked/` na branch principal disparam a publicação do site.
Não há coleta automática. Um líder ou decklist ausente não é inferido.

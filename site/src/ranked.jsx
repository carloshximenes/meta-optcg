import { useState } from 'react';
import { dateBR } from './data.js';
import { EmptyState, Figure, Section, Tabs, ds } from './ui.jsx';
import { LeaderIdentity, LeaderSelector, LeaderTable, Table, cellClass, rateText } from './leader-table.jsx';
import { MatchupMatrix } from './matchup-matrix.jsx';
import { RankedLeaderboard } from './ranked-leaderboard.jsx';

const number = new Intl.NumberFormat('pt-BR');
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percent = (value) => value == null ? '—' : `${decimal.format(value)}%`;
const isQuantityCode = (code) => /^\s*\d+\s*x\s*[a-z]+\d*-\d+/i.test(code);

function SimulatorRanked({ snapshot, cards, section }) {
  const { simulator } = snapshot;
  const ordered = simulator.leaders.filter((item) => !isQuantityCode(item.leader))
    .sort((a, b) => b.total_games - a.total_games || a.leader.localeCompare(b.leader));
  const [selected, setSelected] = useState(ordered[0]?.leader ?? '');
  const [showAll, setShowAll] = useState(false);
  if (!ordered.length) return <EmptyState>Nenhum líder válido disponível no simulador.</EmptyState>;
  const leader = ordered.find((item) => item.leader === selected) ?? ordered[0];
  const names = new Map(ordered.map((item) => [item.leader, item.name]));
  for (const item of ordered) for (const matchup of item.matchups) {
    if (!names.has(matchup.opponent) && matchup.opponent_name) names.set(matchup.opponent, matchup.opponent_name);
  }
  const nameOf = (code) => cards[code]?.name ?? names.get(code) ?? code;
  const top = ordered.slice(0, 20);
  const columns = top.map((item) => item.leader);
  const rows = top.map((item) => {
    const matchups = new Map(item.matchups.map((matchup) => [matchup.opponent, matchup]));
    return {
      code: item.leader,
      cells: columns.map((code) => {
        const matchup = matchups.get(code);
        if (!matchup) return { rate: null, label: '?', mirror: false };
        return {
          rate: matchup.wr, label: percent(matchup.wr), mirror: code === item.leader,
          first: percent(matchup.first_wr), second: percent(matchup.second_wr), games: matchup.games,
          note: `amostra em 1º: ${number.format(matchup.first_games)}; em 2º: ${number.format(matchup.second_games)} partidas`,
        };
      }),
    };
  });
  const matchups = leader.matchups.filter((item) => !isQuantityCode(item.opponent))
    .sort((a, b) => b.games - a.games || a.opponent.localeCompare(b.opponent));
  const visible = showAll ? matchups : matchups.slice(0, 20);

  return (
    <>
      {section === 'top20' && <Section title="Top 20 do simulador" aside="Ordenado por partidas">
        <LeaderTable label="Tabela do ranking Ranked" caption="Líderes mais jogados no simulador" className="min-w-[690px]"
          headings={['Pos.', 'Líder', 'WR', 'Partidas', 'Vitórias', 'Derrotas', 'Uso']}
          cards={cards} nameOf={nameOf}
          rows={top.map((item, index) => ({
            code: item.leader, pos: index + 1,
            cells: [<span className={rateText(item.overall_wr)}>{percent(item.overall_wr)}</span>,
              number.format(item.total_games), number.format(item.wins), number.format(item.losses), percent(item.popularity)],
          }))} />
        <p className="mt-2 text-meta text-ink-3">Deslize a tabela para ver todas as colunas.</p>
      </Section>}

      {section === 'matchups' && <Section title="Confrontos" aside={`Os ${top.length} líderes mais jogados`}>
        <MatchupMatrix label="Matriz de confrontos Ranked" columns={columns} rows={rows} cards={cards} nameOf={nameOf}
          notes={[['?', 'sem dados']]} />
        <p className="mt-2 text-meta text-ink-3">Deslize para ver a matriz. As amostras de 1º e 2º podem ser menores que o total de partidas; passe o cursor sobre uma célula para consultá-las.</p>
      </Section>}

      {section === 'leader' && <Section title="Confrontos por líder" aside="Todos os líderes disponíveis">
        <LeaderSelector options={ordered.map((item) => ({
          code: item.leader, detail: `${item.leader} · ${number.format(item.total_games)} ${item.total_games === 1 ? 'partida' : 'partidas'}`,
        }))} selected={leader.leader} onSelect={(code) => { setSelected(code); setShowAll(false); }} cards={cards} nameOf={nameOf} />
        <div aria-label={`Resumo de ${nameOf(leader.leader)}`} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[
            ['Vitórias', leader.overall_wr, leader.total_games],
            ['Em primeiro', leader.first_wr, leader.first_games_sample],
            ['Em segundo', leader.second_wr, leader.second_games_sample],
          ].map(([label, value, games]) => <Figure key={label} label={label} value={percent(value)}
            valueClassName={rateText(value)} detail={`${number.format(games)} partidas`} />)}
        </div>
        <p className="mt-2 text-meta text-ink-3">As amostras de 1º e 2º não representam necessariamente todas as partidas.</p>
        <div id="ranked-leader-matchups" className="mt-4">
          {visible.length ? <Table label={`Confrontos de ${nameOf(leader.leader)}`}
            headings={['Oponente', 'Vitórias', '1º', '2º', 'Partidas']} className="min-w-[590px]">
            {visible.map((item) => <tr key={item.opponent}>
              <th scope="row" className={`${cellClass} text-data font-normal`}>
                {item.opponent === 'Mobile' ? 'Mobile' : <LeaderIdentity code={item.opponent} cards={cards} nameOf={nameOf} compact />}
              </th>
              <td className={`${cellClass} font-semibold ${rateText(item.wr)}`}>{percent(item.wr)}</td>
              {[[item.first_wr, item.first_games], [item.second_wr, item.second_games]].map(([rate, games], index) =>
                <td key={index} className={`${cellClass} ${rateText(rate)}`}>{percent(rate)}<span className="block text-meta text-ink-3">{number.format(games)} partidas</span></td>)}
              <td className={`${cellClass} text-ink-2`}>{number.format(item.games)}</td>
            </tr>)}
          </Table> : <p role="status" className="text-data text-ink-2">Nenhum confronto disponível para este líder.</p>}
        </div>
        {matchups.length > 20 && <button type="button" aria-expanded={showAll} aria-controls="ranked-leader-matchups"
          onClick={() => setShowAll(!showAll)} className={`mt-3 ${ds.buttonOutline}`}>
          {showAll ? 'Mostrar menos' : `Exibir todos (${matchups.length})`}
        </button>}
      </Section>}
    </>
  );
}

export function RankedStatistics({ snapshots, cards, section }) {
  const current = snapshots[0];

  if (!current) return <EmptyState>Nenhum levantamento Ranked disponível ainda.</EmptyState>;

  return (
    <div>
      <p className="mt-3 text-meta text-ink-3">Data de extração: {dateBR(current.date)} · {number.format(current.simulator.total_matches)} partidas · {current.format}</p>
      <SimulatorRanked snapshot={current} cards={cards} section={section} />
    </div>
  );
}

const rankingTabs = [
  { id: 'global', label: 'Top 100 Global' },
  { id: 'brazil', label: 'Top 20 Brasil' },
];
const simulatorTabs = [
  { id: 'top20', label: 'Top 20 Líderes' },
  { id: 'matchups', label: 'Confrontos' },
  { id: 'leader', label: 'Por líder' },
];

export function Ranked({ snapshots, cards, leaderboard = null }) {
  return (
    <div>
      <h1 className="font-display text-display sm:text-hero">Ranked</h1>
      <p className="mt-1.5 max-w-2xl text-lead text-ink-2">Dados do simulador · {leaderboard ? 'TCG Matchmaking' : snapshots[0]?.source ?? 'TCG Matchmaking'}. Não fazem parte dos resultados de torneios.</p>
      <Tabs tabs={leaderboard ? [...rankingTabs, ...simulatorTabs] : simulatorTabs} label="Seções Ranked" idPrefix="ranked" renderPanel={(id) =>
        id === 'global' || id === 'brazil'
          ? <RankedLeaderboard key={id} leaderboard={leaderboard} scope={id} cards={cards} />
          : <RankedStatistics snapshots={snapshots} cards={cards} section={id} />} />
    </div>
  );
}

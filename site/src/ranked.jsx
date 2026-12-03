import { useRef, useState } from 'react';
import { dateBR } from './data.js';
import { EmptyState, Section, ds } from './ui.jsx';
import { LeaderIdentity, LeaderTable, Table, cellClass, rateText } from './leader-table.jsx';
import { MatchupMatrix } from './matchup-matrix.jsx';
import { RankedLeaderboard } from './ranked-leaderboard.jsx';

const number = new Intl.NumberFormat('pt-BR');
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percent = (value) => value == null ? '—' : `${decimal.format(value)}%`;

function SimulatorRanked({ snapshot, cards }) {
  const { simulator } = snapshot;
  const ordered = [...simulator.leaders].sort((a, b) => b.total_games - a.total_games || a.leader.localeCompare(b.leader));
  const [selected, setSelected] = useState(ordered[0].leader);
  const [showAll, setShowAll] = useState(false);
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
  const matchups = [...leader.matchups].sort((a, b) => b.games - a.games || a.opponent.localeCompare(b.opponent));
  const visible = showAll ? matchups : matchups.slice(0, 20);

  return (
    <>
      <Section title="Top 20 do simulador" aside="Ordenado por partidas">
        <LeaderTable label="Tabela do ranking Ranked" caption="Líderes mais jogados no simulador" className="min-w-[690px]"
          headings={['Pos.', 'Líder', 'WR', 'Partidas', 'Vitórias', 'Derrotas', 'Uso']}
          cards={cards} nameOf={nameOf}
          rows={top.map((item, index) => ({
            code: item.leader, pos: index + 1,
            cells: [<span className={rateText(item.overall_wr)}>{percent(item.overall_wr)}</span>,
              number.format(item.total_games), number.format(item.wins), number.format(item.losses), percent(item.popularity)],
          }))} />
        <p className="mt-2 text-meta text-ink-3">Deslize a tabela para ver todas as colunas.</p>
      </Section>

      <Section title="Confrontos" aside={`Os ${top.length} líderes mais jogados`}>
        <MatchupMatrix label="Matriz de confrontos Ranked" columns={columns} rows={rows} cards={cards} nameOf={nameOf}
          notes={[['?', 'sem dados']]} />
        <p className="mt-2 text-meta text-ink-3">Deslize para ver a matriz. As amostras de 1º e 2º podem ser menores que o total de partidas; passe o cursor sobre uma célula para consultá-las.</p>
      </Section>

      <Section title="Confrontos por líder" aside="Todos os líderes disponíveis">
        <label className="flex max-w-md flex-col gap-1 text-label font-medium text-ink-2">
          Escolha um líder
          <select value={leader.leader} onChange={(event) => { setSelected(event.target.value); setShowAll(false); }}
            className={`min-h-11 px-3 text-label ${ds.control}`}>
            {ordered.map((item) => <option key={item.leader} value={item.leader}>{nameOf(item.leader)} · {item.leader} · {number.format(item.total_games)} partidas</option>)}
          </select>
        </label>
        <div aria-label={`Resumo de ${nameOf(leader.leader)}`} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[
            ['Vitórias', leader.overall_wr, leader.total_games],
            ['Em primeiro', leader.first_wr, leader.first_games_sample],
            ['Em segundo', leader.second_wr, leader.second_games_sample],
          ].map(([label, value, games]) => <div key={label} className={`${ds.card} px-3 py-2`}>
            <p className="text-meta text-ink-3">{label}</p>
            <p className={`mt-1 font-display text-figure tabular-nums ${rateText(value)}`}>{percent(value)}</p>
            <p className="text-meta text-ink-2">{number.format(games)} partidas</p>
          </div>)}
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
      </Section>
    </>
  );
}

function RankedStatistics({ snapshots, cards, embedded = false }) {
  const current = snapshots[0];

  if (!current) return <EmptyState>Nenhum levantamento Ranked disponível ainda.</EmptyState>;

  return (
    <div>
      {!embedded && <>
        <h1 className="font-display text-display sm:text-hero">Ranked</h1>
        <p className="mt-1.5 max-w-2xl text-lead text-ink-2">Dados do simulador · {current.source}. Não fazem parte dos resultados de torneios.</p>
      </>}
      <p className="mt-3 text-meta text-ink-3">Data de extração: {dateBR(current.date)} · {number.format(current.simulator.total_matches)} partidas · {current.format}</p>
      <SimulatorRanked snapshot={current} cards={cards} />
    </div>
  );
}

const tabs = [
  { id: 'global', label: 'Global' },
  { id: 'brazil', label: 'Brasil' },
  { id: 'leaders', label: 'Líderes e confrontos' },
];

export function Ranked({ snapshots, cards, leaderboard = null }) {
  const [tab, setTab] = useState('global');
  const tabRefs = useRef([]);
  if (!leaderboard) return <RankedStatistics snapshots={snapshots} cards={cards} />;
  const onTabKeyDown = (event, index) => {
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    setTab(tabs[next].id);
    tabRefs.current[next]?.focus();
  };
  return (
    <div>
      <h1 className="font-display text-display sm:text-hero">Ranked</h1>
      <p className="mt-1.5 max-w-2xl text-lead text-ink-2">Dados do simulador · TCG Matchmaking. Não fazem parte dos resultados de torneios.</p>
      <div role="tablist" aria-label="Seções Ranked" className={`mt-5 pt-2 ${ds.tabList}`}>
        {tabs.map((item, index) => <button key={item.id} id={`ranked-tab-${item.id}`} type="button" role="tab"
          aria-selected={tab === item.id} aria-controls={`ranked-panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1}
          ref={(element) => { tabRefs.current[index] = element; }} onClick={() => setTab(item.id)}
          onKeyDown={(event) => onTabKeyDown(event, index)} className={ds.tab(tab === item.id)}>{item.label}</button>)}
      </div>
      {tabs.map((item) => <div key={item.id} id={`ranked-panel-${item.id}`} role="tabpanel"
        aria-labelledby={`ranked-tab-${item.id}`} hidden={tab !== item.id}>
        {tab === item.id && (item.id === 'leaders'
          ? <RankedStatistics snapshots={snapshots} cards={cards} embedded />
          : <RankedLeaderboard key={item.id} leaderboard={leaderboard} scope={item.id} cards={cards} />)}
      </div>)}
    </div>
  );
}

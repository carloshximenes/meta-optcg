import { useState } from 'react';
import { dateBR, leaderName } from './data.js';
import { EmptyState, Section, ds } from './ui.jsx';
import { LeaderTable, rateText } from './leader-table.jsx';
import { MatchupMatrix } from './matchup-matrix.jsx';

const number = new Intl.NumberFormat('pt-BR');
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percent = (value) => value == null ? '—' : `${decimal.format(value)}%`;
const snapshotId = (snapshot) => `${snapshot.format}:${snapshot.date}`;

export function Ranked({ snapshots, cards }) {
  const ordered = [...snapshots].sort((a, b) => b.date.localeCompare(a.date) || b.format.localeCompare(a.format));
  const [selected, setSelected] = useState(() => ordered[0] ? snapshotId(ordered[0]) : '');
  const current = ordered.find((snapshot) => snapshotId(snapshot) === selected) ?? ordered[0];

  if (!current) return <EmptyState>Nenhum levantamento Ranked disponível ainda.</EmptyState>;

  const { columns, rows } = current.matchups;
  const leaders = [...new Set([...columns, ...rows.map((row) => row.leader)])];
  const columnIndex = new Map(columns.map((code, index) => [code, index]));
  const rowsByLeader = new Map(rows.map((row) => [row.leader, row]));
  const directRate = (leader, opponent) => rowsByLeader.get(leader)?.winRates[columnIndex.get(opponent)];
  const matchup = (leader, opponent) => {
    if (leader === opponent) return { value: 50, inferred: false };
    const direct = directRate(leader, opponent);
    if (direct != null) return { value: direct, inferred: false };
    const reverse = directRate(opponent, leader);
    return reverse == null
      ? { value: null, inferred: false }
      : { value: Math.round((100 - reverse) * 10) / 10, inferred: true };
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-display sm:text-hero">Ranked</h1>
          <p className="mt-1.5 max-w-2xl text-lead text-ink-2">
            Dados do simulador · {current.source}. Não fazem parte dos resultados de torneios.
          </p>
        </div>
        <label className="flex flex-col gap-1 text-label font-medium text-ink-2">
          Formato e data
          <select value={snapshotId(current)} onChange={(event) => setSelected(event.target.value)}
            className={`min-h-9 px-3 text-label font-medium ${ds.control}`}>
            {ordered.map((snapshot) => (
              <option key={snapshotId(snapshot)} value={snapshotId(snapshot)}>
                {snapshot.format} - {dateBR(snapshot.date)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <Section title="Top 10 do simulador" aside={`${current.format} · ${dateBR(current.date)}`}>
        <LeaderTable label="Tabela do ranking Ranked" caption="Ranking de líderes do simulador" className="min-w-[690px]"
          headings={['Pos.', 'Líder', 'WR', 'Rating', 'Partidas', 'Vitórias', 'Derrotas']}
          cards={cards} nameOf={(code) => leaderName(code, cards)}
          rows={current.ranking.map((row) => ({
            key: row.rank, pos: row.rank, code: row.leader,
            cells: [
              <span className={rateText(row.winRate)}>{percent(row.winRate)}</span>,
              row.rating.toFixed(2).replace('.', ','),
              number.format(row.matches), number.format(row.wins), number.format(row.losses),
            ],
          }))} />
        <p className="mt-2 text-meta text-ink-3">Deslize a tabela para ver todas as colunas.</p>
      </Section>

      <Section title="Confrontos" aside="Taxa de vitória no simulador">
        <MatchupMatrix label="Matriz de confrontos Ranked" columns={leaders} cards={cards} nameOf={(code) => leaderName(code, cards)}
          notes={[['*', 'calculado a partir do confronto inverso'], ['?', 'sem dados']]}
          rows={leaders.map((leader) => ({
            code: leader,
            cells: leaders.map((opponent) => {
              const { value, inferred } = matchup(leader, opponent);
              return {
                rate: value, mirror: leader === opponent, label: value == null ? '?' : percent(value),
                marker: inferred ? '*' : null, note: inferred ? 'calculado a partir do confronto inverso' : null,
              };
            }),
          }))} />
        <p className="mt-2 text-meta text-ink-3">Deslize para ver os confrontos.</p>
      </Section>
    </div>
  );
}

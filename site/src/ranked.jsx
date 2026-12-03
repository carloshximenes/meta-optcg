import { useState } from 'react';
import { dateBR, leaderName } from './data.js';
import { ColorDots, EmptyState, LeaderThumb, Section, ds } from './ui.jsx';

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
        <div role="region" aria-label="Tabela do ranking Ranked" tabIndex={0} className="relative overflow-x-auto rounded-box border border-line bg-sheet">
          <table className="w-full min-w-[690px] text-left text-data tabular-nums">
            <caption className="sr-only">Ranking de líderes do simulador</caption>
            <thead className="border-b border-line bg-sheet-2 text-label font-medium text-ink-2">
              <tr>
                <th scope="col" className="px-3 py-3">Pos.</th>
                <th scope="col" className="px-3 py-3">Líder</th>
                <th scope="col" className="px-3 py-3 text-right">WR</th>
                <th scope="col" className="px-3 py-3 text-right">Rating</th>
                <th scope="col" className="px-3 py-3 text-right">Partidas</th>
                <th scope="col" className="px-3 py-3 text-right">Vitórias</th>
                <th scope="col" className="px-3 py-3 text-right">Derrotas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {current.ranking.map((row) => (
                <tr key={row.rank}>
                  <td className={`px-3 py-2 font-display text-rank ${row.rank === 1 ? 'text-mark' : 'text-ink-2'}`}>{row.rank}</td>
                  <th scope="row" className="px-3 py-2 font-normal">
                    <span className="flex items-center gap-2">
                      <LeaderThumb code={row.leader} cards={cards} />
                      <span className="whitespace-nowrap">
                        <span className="flex items-center gap-1.5 font-bold">
                          <ColorDots code={row.leader} cards={cards} />
                          {leaderName(row.leader, cards)}
                        </span>
                        <span className="block text-meta text-ink-3">{row.leader}</span>
                      </span>
                    </span>
                  </th>
                  <td className="px-3 py-2 text-right font-bold text-accent">{percent(row.winRate)}</td>
                  <td className="px-3 py-2 text-right font-bold">{row.rating.toFixed(2).replace('.', ',')}</td>
                  <td className="px-3 py-2 text-right">{number.format(row.matches)}</td>
                  <td className="px-3 py-2 text-right">{number.format(row.wins)}</td>
                  <td className="px-3 py-2 text-right">{number.format(row.losses)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-meta text-ink-3">Deslize a tabela para ver todas as colunas.</p>
      </Section>

      <Section title="Confrontos" aside="Taxa de vitória no simulador">
        <aside aria-label="Legenda dos confrontos" className="mb-3 rounded-box border border-line bg-sheet px-4 py-3 text-data text-ink-2">
          <p className="font-semibold text-ink">Legenda</p>
          <p className="mt-1">Cada valor é a taxa de vitória do líder da linha contra o líder da coluna.</p>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            <li><span className="font-semibold text-ink">50%</span> para o mesmo líder</li>
            <li><span className="font-semibold text-ink">*</span> calculado a partir do confronto inverso</li>
            <li><span className="font-semibold text-ink">?</span> sem dados</li>
          </ul>
          <p className="mt-2 text-meta text-ink-3">Deslize para ver os confrontos.</p>
        </aside>
        <div role="region" aria-label="Matriz de confrontos Ranked" tabIndex={0} className="relative overflow-x-auto rounded-box border border-line bg-sheet">
          <table className="w-full border-collapse text-left text-meta tabular-nums">
            <caption className="sr-only">Taxa de vitória dos líderes das linhas contra os líderes das colunas</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 min-w-20 border-b border-r border-line bg-sheet-2 px-2 py-2 text-center">Líder / contra</th>
                {leaders.map((code) => (
                  <th key={code} scope="col" title={`${leaderName(code, cards)} ${code}`} className="min-w-20 border-b border-r border-line bg-sheet-2 px-2 py-2 text-center">
                    <span className="inline-flex"><LeaderThumb code={code} cards={cards} size="h-12 w-12" /></span>
                    <span aria-hidden="true" className="block whitespace-nowrap text-meta font-normal text-ink-3">{code}</span>
                    <span className="sr-only">{leaderName(code, cards)} {code}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leaders.map((leader) => (
                <tr key={leader}>
                  <th scope="row" title={`${leaderName(leader, cards)} ${leader}`} className="sticky left-0 z-10 border-b border-r border-line bg-sheet px-2 py-2 text-center">
                    <span className="inline-flex"><LeaderThumb code={leader} cards={cards} size="h-12 w-12" /></span>
                    <span aria-hidden="true" className="block whitespace-nowrap text-meta font-normal text-ink-3">{leader}</span>
                    <span className="sr-only">{leaderName(leader, cards)} {leader}</span>
                  </th>
                  {leaders.map((opponent) => {
                    const { value, inferred } = matchup(leader, opponent);
                    return (
                      <td key={opponent} className={`border-b border-r border-line px-2 py-3 text-center font-semibold ${value == null || value === 50 ? '' : value > 50 ? 'bg-green-900/35' : 'bg-red-900/35'}`}>
                        {value == null ? <span aria-label="Sem dados">?</span> : percent(value)}{inferred && <><span aria-hidden="true">*</span><span className="sr-only"> calculado a partir do confronto inverso</span></>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

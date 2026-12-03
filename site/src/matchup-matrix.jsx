import { useState } from 'react';
import { Icon, LeaderThumb } from './ui.jsx';

const number = new Intl.NumberFormat('pt-BR');
const WIN = '#34d399';
const LOSS = '#fb7185';
const mix = (color, amount) => `color-mix(in srgb, ${color} ${amount}%, var(--color-sheet-2))`;
const scale = [
  [35, mix(LOSS, 34)], [42, mix(LOSS, 24)], [47, mix(LOSS, 13)], [53, mix('var(--color-ink)', 10)],
  [58, mix(WIN, 13)], [65, mix(WIN, 24)], [Infinity, mix(WIN, 34)],
];
const tint = (rate) => scale.find(([limit]) => rate < limit)[1];
const divider = 'color-mix(in srgb, var(--color-ink) 8%, transparent)';
const mirrorPattern = 'repeating-linear-gradient(-45deg, color-mix(in srgb, var(--color-ink) 7%, transparent) 0 1px, transparent 1px 7px)';
const fewGames = (cell) => cell.games != null && cell.games < 20;

function MatrixCell({ cell, small = false }) {
  return (
    <>
      <span className={`flex items-center justify-center font-semibold leading-none tabular-nums ${small ? 'h-[26px] text-title' : 'h-7 text-figure'} ${fewGames(cell) || cell.rate == null ? 'text-ink-3' : 'text-ink'}`}>
        {cell.label}{cell.marker && <span aria-hidden="true">{cell.marker}</span>}
      </span>
      {cell.first != null && <span className="block px-2">
        <span className="grid grid-cols-[repeat(2,minmax(min-content,1fr))] border-y text-center" style={{ borderColor: divider }}>
          {[['1º', cell.first], ['2º', cell.second]].map(([label, value], index) => (
            <span key={label} className={`flex flex-col items-center justify-center ${small ? 'h-7 gap-[3px]' : 'h-8 gap-1'}`} style={index ? undefined : { borderRight: `1px solid ${divider}` }}>
              <span className={`block font-semibold leading-none text-ink-3 ${small ? 'text-micro' : 'text-tiny'}`}>{label}</span>
              <span className={`block whitespace-nowrap leading-none tabular-nums text-ink ${small ? 'text-meta' : 'text-label'}`}>{value}</span>
            </span>
          ))}
        </span>
      </span>}
      {cell.games != null && <span className={`flex items-center justify-center leading-none tabular-nums text-ink ${small ? 'h-[18px] text-tiny' : 'h-5 text-meta'}`}>{number.format(cell.games)}</span>}
    </>
  );
}

function MatrixLegend({ split, notes }) {
  const [open, setOpen] = useState(false);
  const step = (index) => <span className="inline-flex h-[13px] w-[13px] shrink-0 items-center justify-center rounded-full border border-accent/60 text-micro font-bold leading-none text-accent">{index}</span>;
  const steps = split
    ? ['Taxa de vitória do líder da linha contra o da coluna', 'Indo primeiro e indo segundo', 'Partidas por trás desses números']
    : ['Taxa de vitória do líder da linha contra o da coluna'];
  const swatch = 'block h-[15px] w-[26px] shrink-0 rounded-[3px]';
  return (
    <aside aria-label="Legenda da matriz" className="mb-3 overflow-hidden rounded-box border border-line bg-sheet px-3 py-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-2 py-0.5 text-label font-medium text-ink-2 sm:hidden">
        Como ler a matriz<Icon name="down" className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`${open ? 'flex' : 'hidden'} mt-2 flex-wrap items-start gap-x-5 gap-y-3 sm:mt-0 sm:flex`}>
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="block w-24 shrink-0 overflow-hidden rounded-md py-[9px]" style={{ backgroundColor: tint(64) }}>
            <MatrixCell cell={split ? { rate: 64, label: '64%', first: '71%', second: '58%', games: 42 } : { rate: 64, label: '64%' }} small />
          </span>
          <span>
            <span className="mb-1.5 block text-meta font-semibold leading-none text-ink-2">Como ler uma célula</span>
            <ul className="space-y-[5px] text-meta leading-[14px] text-ink-2">
              {steps.map((text, index) => <li key={text} className="flex items-center gap-1.5">{step(index + 1)}{text}</li>)}
            </ul>
          </span>
        </div>
        <div className="border-line sm:border-l sm:pl-5">
          <span className="mb-1.5 block text-meta font-semibold leading-none text-ink-2">Escala de cores</span>
          <span className="flex">{scale.map(([limit, color]) => <span key={limit} className="block h-[15px] w-[30px] first:rounded-l-[3px] last:rounded-r-[3px]" style={{ backgroundColor: color }} />)}</span>
          <span aria-hidden="true" className="ml-[30px] mt-1 flex text-micro leading-none tabular-nums text-ink-3">
            {scale.slice(0, -1).map(([limit]) => <span key={limit} className="block w-[30px] -translate-x-1/2 text-center">{limit}%</span>)}
          </span>
          <span className="sr-only">Vermelho abaixo de 47%, neutro de 47% a 53%, verde acima de 53%; quanto mais forte, maior a diferença.</span>
        </div>
        <div className="border-line sm:border-l sm:pl-5">
          <span className="mb-1.5 block text-meta font-semibold leading-none text-ink-2">Células especiais</span>
          <ul className="space-y-[5px] text-meta leading-[14px] text-ink-2">
            <li className="flex items-center gap-2"><span className={swatch} style={{ backgroundColor: tint(50) }} />Equilibrado (47% a 53%): é um resultado, não uma célula vazia</li>
            {split && <li className="flex items-center gap-2"><span className={`${swatch} bg-sheet-2`} />Menos de 20 partidas: sem cor e número apagado</li>}
            <li className="flex items-center gap-2"><span className={`${swatch} border border-line`} style={{ backgroundImage: mirrorPattern }} />Mesmo líder: 50%{split ? ', com a divisão de primeiro e segundo' : ''}</li>
            {notes.map(([symbol, text]) => (
              <li key={symbol} className="flex items-center gap-2"><span className={`${swatch} flex items-center justify-center bg-sheet-2 font-semibold text-ink`}>{symbol}</span>{text}</li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}

function MatrixLeader({ code, cards, nameOf, scope }) {
  return (
    <th scope={scope} title={`${nameOf(code)} ${code}`} className={`bg-sheet px-1 py-1.5 text-center font-medium ${scope === 'row' ? 'sticky left-0 z-10 shadow-[0_0_0_2px_var(--color-sheet),-8px_0_0_0_var(--color-sheet)]' : 'rounded-md'}`}>
      <span className="flex flex-col items-center gap-1">
        <LeaderThumb code={code} cards={cards} size="h-12 w-12" />
        <span aria-hidden="true" className="whitespace-nowrap text-tiny leading-none text-ink-3">{code}</span>
        <span className="sr-only">{nameOf(code)} {code}</span>
      </span>
    </th>
  );
}

function TotalCell({ total, title, name }) {
  const tone = total.rate == null ? 'neutral' : total.rate > 52 ? 'positive' : total.rate < 48 ? 'negative' : 'neutral';
  const color = tone === 'positive' ? WIN : tone === 'negative' ? LOSS : 'var(--color-ink-2)';
  const rate = total.rate == null ? '—' : `${Math.round(total.rate)}%`;
  return (
    <td aria-label={`${name} ${title.toLowerCase()}: ${rate}, ${number.format(total.games)} partidas`} className="min-w-20 border-l-2 border-line px-2.5 text-center align-middle">
      <span className="block text-title font-semibold leading-none tabular-nums" style={{ color }}>{rate}</span>
      <span aria-hidden="true" className="relative mx-auto mt-2 block h-1.5 w-full rounded-full bg-ink/12">
        <span className="absolute left-1/2 top-[-2px] h-2.5 w-px bg-ink-3" />
        {total.rate != null && <span className="absolute top-0 h-full rounded-full" style={{ backgroundColor: color, left: total.rate >= 50 ? '50%' : `${50 - Math.min((50 - total.rate) * 2, 50)}%`, width: `${Math.min(Math.abs(total.rate - 50) * 2, 50)}%` }} />}
      </span>
      <span className="mt-1.5 block text-meta leading-none tabular-nums text-ink-3">{number.format(total.games)}</span>
    </td>
  );
}

/**
 * Matriz de confrontos no layout do OPlay, usada pelo OPlay e pelo Ranked.
 * rows: [{ code, cells: [{ rate, label, mirror, first?, second?, games?, marker?, note? }], total?: { rate, games } }]
 * notes: símbolos extras da legenda, como [['*', 'calculado a partir do confronto inverso']].
 */
export function MatchupMatrix({ label, columns, rows, cards, nameOf, totalTitle, notes = [] }) {
  const split = rows.some((row) => row.cells.some((cell) => cell.first != null));
  return (
    <>
      <MatrixLegend split={split} notes={notes} />
      <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto rounded-box border border-line bg-sheet p-1">
        <table className="w-full border-separate border-spacing-[2px] text-meta">
          <caption className="sr-only">Taxa de vitória dos líderes das linhas contra os líderes das colunas</caption>
          <thead><tr>
            <th scope="col" className="sticky left-0 z-20 bg-sheet p-0 align-bottom shadow-[0_0_0_2px_var(--color-sheet),-8px_0_0_0_var(--color-sheet)]">
              <span className="relative m-0.5 block h-[92px] min-w-[86px] overflow-hidden rounded-lg border border-line">
                <span aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(to top right, color-mix(in srgb, var(--color-accent) 16%, var(--color-sheet)) 49.5%, var(--color-line) 49.5% 50.5%, var(--color-sheet-2) 50.5%)' }} />
                <span className="absolute right-1.5 top-2 whitespace-nowrap text-meta font-bold text-ink-2"><span aria-hidden="true">Opp →</span><span className="sr-only">Oponente</span></span>
                <span className="absolute bottom-2 left-1.5 whitespace-nowrap text-meta font-bold text-accent">↓ Líder</span>
              </span>
            </th>
            {columns.map((code) => <MatrixLeader key={code} code={code} cards={cards} nameOf={nameOf} scope="col" />)}
            {totalTitle && <th scope="col" className="whitespace-nowrap px-2 align-bottom text-tiny font-semibold text-ink-2">{totalTitle}</th>}
          </tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.code}>
              <MatrixLeader code={row.code} cards={cards} nameOf={nameOf} scope="row" />
              {row.cells.map((cell, index) => {
                const background = cell.mirror ? { backgroundImage: mirrorPattern } : { backgroundColor: cell.rate == null || fewGames(cell) ? 'var(--color-sheet-2)' : tint(cell.rate) };
                const text = `${nameOf(row.code)} contra ${nameOf(columns[index])}: ${cell.rate == null ? 'sem dados' : cell.label}${cell.first != null ? `, 1º ${cell.first}, 2º ${cell.second}` : ''}${cell.games != null ? `, ${number.format(cell.games)} partidas` : ''}${cell.note ? `, ${cell.note}` : ''}`;
                return (
                  <td key={columns[index]} aria-label={text} title={text} style={background} className={`min-w-[90px] overflow-hidden rounded-md px-0 py-[9px] align-middle ${cell.first == null ? 'h-[72px]' : ''}`}>
                    <MatrixCell cell={cell} />
                  </td>
                );
              })}
              {totalTitle && <TotalCell total={row.total} title={totalTitle} name={nameOf(row.code)} />}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}

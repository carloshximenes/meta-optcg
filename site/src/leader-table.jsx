import { useId, useState } from 'react';
import { normalizeSearch } from './data.js';
import { ColorDots, Icon, LeaderThumb, Link, ds } from './ui.jsx';

const tableClass = 'w-full text-left text-data tabular-nums';
const headClass = 'whitespace-nowrap border-b border-line bg-sheet-2 px-3 py-2 text-label font-medium text-ink-2';
export const cellClass = 'border-b border-line px-3 py-2';
const colorsPt = { Red: 'vermelho', Green: 'verde', Blue: 'azul', Purple: 'roxo', Black: 'preto', Yellow: 'amarelo' };
const leaderSeries = ['OP', 'EB', 'ST', 'P'];
const codeOrder = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

export function rateTone(value, matrix = false) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'neutral';
  const margin = matrix ? 3 : 2;
  return value > 50 + margin ? 'positive' : value < 50 - margin ? 'negative' : 'neutral';
}

export const rateText = (value) => ({ positive: 'text-emerald-300', negative: 'text-rose-300', neutral: 'text-ink' })[rateTone(value)];

export function LeaderIdentity({ code, cards, nameOf, image, compact = false, detail = code, to, favorite = false }) {
  const colors = cards[code]?.colors ?? [];
  const identity = (
    <span className="min-w-0">
      <span className="flex items-center gap-1.5 font-semibold">
        <ColorDots code={code} cards={cards} />
        {colors.length > 0 && <span className="sr-only">Cores: {colors.map((color) => colorsPt[color] ?? color).join(', ')}. </span>}
        <span>{nameOf(code)}</span>
      </span>
      <span className="block text-meta font-normal text-ink-3">{detail}</span>
    </span>
  );
  return (
    <span className="inline-flex items-center gap-2 text-left">
      {image ? (
        <img src={image} alt="" loading="lazy" className={`${compact ? 'h-10 w-10' : 'h-12 w-12'} shrink-0 rounded-lg border border-line bg-sheet-2 object-cover object-[50%_22%]`} />
      ) : <LeaderThumb code={code} cards={cards} size={compact ? 'h-10 w-10' : 'h-12 w-12'} />}
      {to ? <Link to={to} className="min-w-0 hover:underline">{identity}</Link> : identity}
      {favorite && <span aria-label="Favorito"><Icon name="star" filled className="h-4 w-4 shrink-0 text-accent" /></span>}
    </span>
  );
}

export function LeaderSelector({ options, selected, onSelect, cards, nameOf }) {
  const [query, setQuery] = useState('');
  const searchId = useId();
  const current = options.find((item) => item.code === selected);
  const search = normalizeSearch(query.trim());
  const seriesIndex = (code) => {
    const series = code.match(/^(OP|EB|ST|P)(?=\d|-)/i)?.[1]?.toUpperCase();
    const index = leaderSeries.indexOf(series);
    return index === -1 ? leaderSeries.length : index;
  };
  const visible = options.filter((item) => normalizeSearch(`${nameOf(item.code)} ${item.code}`).includes(search))
    .sort((a, b) => seriesIndex(a.code) - seriesIndex(b.code) || codeOrder.compare(b.code, a.code));
  const groups = new Map();
  for (const item of visible) {
    const edition = item.code.split('-')[0];
    if (!groups.has(edition)) groups.set(edition, []);
    groups.get(edition).push(item);
  }
  const chooseLeader = (event, code) => {
    const details = event.currentTarget.closest('details');
    onSelect(code);
    setQuery('');
    if (details) {
      details.open = false;
      details.querySelector('summary')?.focus();
    }
  };

  return (
    <>
      <p className="mb-1 text-label font-medium text-ink-2">Escolha um líder</p>
      <details className={`relative max-w-md ${ds.control}`} onToggle={(event) => {
        if (!event.currentTarget.open) setQuery('');
      }}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2" aria-label={`Escolher líder: ${nameOf(current.code)} · ${current.detail}`}>
          <LeaderIdentity code={current.code} cards={cards} image={current.image} nameOf={nameOf} detail={current.detail} compact />
          <Icon name="down" className="h-4 w-4 shrink-0 text-ink-3" />
        </summary>
        <search className="border-t border-line p-2">
          <label className="sr-only" htmlFor={searchId}>Buscar líder por nome ou código</label>
          <input id={searchId} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nome ou código" autoCapitalize="none" autoCorrect="off" spellCheck="false"
            className="min-h-11 w-full rounded-lg border border-line bg-sheet px-3 text-input text-ink" />
        </search>
        <div role="group" aria-label="Líderes disponíveis" className="max-h-80 overflow-y-auto p-1">
          {[...groups].map(([edition, items]) => (
            <fieldset key={edition} className="border-t border-line">
              <legend className="px-2 text-label font-semibold text-ink-2">{edition}</legend>
              {items.map((item) => (
                <button key={item.code} type="button" aria-pressed={selected === item.code} onClick={(event) => chooseLeader(event, item.code)}
                  className={`flex w-full min-h-11 items-center rounded-lg px-2 py-1 text-left hover:bg-sheet-2 ${selected === item.code ? 'bg-sheet-2' : ''}`}>
                  <LeaderIdentity code={item.code} cards={cards} image={item.image} nameOf={nameOf} detail={item.detail} compact />
                </button>
              ))}
            </fieldset>
          ))}
          {visible.length === 0 && <p role="status" className="px-3 py-2 text-data text-ink-2">Nenhum líder encontrado.</p>}
        </div>
      </details>
    </>
  );
}

export function Table({ label, caption = label, headings, children, className = '', fixedPosition = false }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto rounded-box border border-line bg-sheet">
      <table className={`${tableClass} ${className}`}>
        <caption className="sr-only">{caption}</caption>
        {fixedPosition && <colgroup><col className="w-[76px]" /></colgroup>}
        <thead><tr>{headings.map((heading, index) => typeof heading === 'string'
          ? <th key={heading} scope="col" className={headClass}>{fixedPosition && index === 0 ? <span className="block min-w-[52px]">{heading}</span> : heading}</th>
          : <th key={heading.key} scope="col" className={headClass} title={heading.title} aria-sort={heading.sort}>{heading.content}</th>
        )}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/**
 * Tabela de líderes no layout da tier list do OPlay, usada pelo OPlay e pelo Ranked.
 * rows: [{ group }] para separadores ou [{ key, pos, code, image?, cells: [conteúdo das colunas após “Líder”] }].
 */
export function LeaderTable({ label, caption, headings, rows, cards, nameOf, className = '' }) {
  return (
    <Table label={label} caption={caption} headings={headings} className={className} fixedPosition>
      {rows.map((row, index) => row.group != null
        ? <tr key={`group-${index}`}><th scope="rowgroup" colSpan={headings.length} className="bg-sheet-2 px-3 py-2 text-left text-label font-semibold">{row.group}</th></tr>
        : (
          <tr key={row.key ?? row.code ?? index}>
            <td className={`${cellClass} text-data`}>{row.pos}</td>
            <th scope="row" className={`${cellClass} text-data font-normal`}>
              <LeaderIdentity code={row.code} cards={cards} nameOf={nameOf} image={row.image} to={row.to} favorite={row.favorite} compact />
            </th>
            {row.cells.map((cell, i) => <td key={i} className={`${cellClass} whitespace-nowrap text-data`}>{cell}</td>)}
          </tr>
        ))}
    </Table>
  );
}

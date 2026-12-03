import { ColorDots, LeaderThumb } from './ui.jsx';

const tableClass = 'w-full text-left text-data tabular-nums';
const headClass = 'whitespace-nowrap border-b border-line bg-sheet-2 px-3 py-2 text-label font-medium text-ink-2';
export const cellClass = 'border-b border-line px-3 py-2';
const colorsPt = { Red: 'vermelho', Green: 'verde', Blue: 'azul', Purple: 'roxo', Black: 'preto', Yellow: 'amarelo' };

export function rateTone(value, matrix = false) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'neutral';
  const margin = matrix ? 3 : 2;
  return value > 50 + margin ? 'positive' : value < 50 - margin ? 'negative' : 'neutral';
}

export const rateText = (value) => ({ positive: 'text-emerald-300', negative: 'text-rose-300', neutral: 'text-ink' })[rateTone(value)];

export function LeaderIdentity({ code, cards, nameOf, image, compact = false, detail = code }) {
  const colors = cards[code]?.colors ?? [];
  return (
    <span className="inline-flex items-center gap-2 text-left">
      {image ? (
        <img src={image} alt="" loading="lazy" className={`${compact ? 'h-10 w-10' : 'h-12 w-12'} shrink-0 rounded-lg border border-line bg-sheet-2 object-cover object-[50%_22%]`} />
      ) : <LeaderThumb code={code} cards={cards} size={compact ? 'h-10 w-10' : 'h-12 w-12'} />}
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 font-semibold">
          <ColorDots code={code} cards={cards} />
          {colors.length > 0 && <span className="sr-only">Cores: {colors.map((color) => colorsPt[color] ?? color).join(', ')}. </span>}
          <span>{nameOf(code)}</span>
        </span>
        <span className="block text-meta font-normal text-ink-3">{detail}</span>
      </span>
    </span>
  );
}

export function Table({ label, caption = label, headings, children, className = '' }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto rounded-box border border-line bg-sheet">
      <table className={`${tableClass} ${className}`}>
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{headings.map((heading) => <th key={heading} scope="col" className={headClass}>{heading}</th>)}</tr></thead>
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
    <Table label={label} caption={caption} headings={headings} className={className}>
      {rows.map((row, index) => row.group != null
        ? <tr key={`group-${index}`}><th scope="rowgroup" colSpan={headings.length} className="bg-sheet-2 px-3 py-2 text-left text-label font-semibold">{row.group}</th></tr>
        : (
          <tr key={row.key ?? row.code ?? index}>
            <td className={`${cellClass} text-data`}>{row.pos}</td>
            <th scope="row" className={`${cellClass} text-data font-normal`}>
              <LeaderIdentity code={row.code} cards={cards} nameOf={nameOf} image={row.image} compact />
            </th>
            {row.cells.map((cell, i) => <td key={i} className={`${cellClass} whitespace-nowrap text-data`}>{cell}</td>)}
          </tr>
        ))}
    </Table>
  );
}

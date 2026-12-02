// Componentes visuais reaproveitados pelas páginas.
import { useState } from 'react';
import { COLOR_HEX, cardImage, colorFill, leaderColors, leaderName, dateParts } from './data.js';
import { deckGroups, deckStats } from './deck-stats.js';

export const Link = ({ to, className = '', children, ...rest }) => (
  <a href={`#${to}`} className={className} {...rest}>
    {children}
  </a>
);

export function Section({ title, action, children, className = '' }) {
  return (
    <section className={`mt-10 ${className}`}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight text-white">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export const Panel = ({ className = '', children }) => (
  <div className={`rounded-2xl border border-white/10 bg-zinc-900/70 ${className}`}>{children}</div>
);

export function SectionLink({ to, children }) {
  return (
    <Link to={to} className="text-sm font-medium text-blue-400 hover:text-blue-300">
      {children} →
    </Link>
  );
}

export function ColorDots({ code, cards }) {
  const cs = leaderColors(code, cards);
  return (
    <span className="inline-flex shrink-0 gap-0.5" aria-hidden>
      {(cs.length ? cs : ['#52525b']).map((c, i) => (
        <span key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
      ))}
    </span>
  );
}

/** Miniatura do líder: recorte da arte da carta. */
export function LeaderThumb({ code, cards, size = 'h-10 w-10' }) {
  const [erro, setErro] = useState(false);
  if (!code || erro) {
    return <div className={`${size} shrink-0 rounded-lg bg-zinc-800`} style={{ background: code ? colorFill(code, cards) : undefined }} />;
  }
  return (
    <img
      src={cardImage(code, cards)}
      alt=""
      loading="lazy"
      onError={() => setErro(true)}
      className={`${size} shrink-0 rounded-lg object-cover object-[50%_22%] ring-1 ring-white/10`}
    />
  );
}

export function LeaderLabel({ code, cards, edition, small = false }) {
  const content = (
    <span className="inline-flex min-w-0 items-center gap-2">
      <ColorDots code={code} cards={cards} />
      <span className={`truncate ${small ? 'text-sm' : ''}`}>{leaderName(code, cards)}</span>
      {code && <span className="shrink-0 text-xs text-zinc-500">{code}</span>}
    </span>
  );
  return code ? (
    <Link to={`/${edition}/lider/${code}`} className="min-w-0 hover:text-blue-300">
      {content}
    </Link>
  ) : (
    content
  );
}

export function StatCard({ label, value, hint, icon }) {
  return (
    <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-4 backdrop-blur">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
        {icon && <span className="text-blue-400">{icon}</span>}
        {label}
      </div>
      <div className="mt-1 text-3xl font-bold tabular-nums text-white">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-zinc-500">{hint}</div>}
    </div>
  );
}

export function Bar({ value, max = 1, fill = '#3e63dd', className = 'h-2' }) {
  const w = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  return (
    <div className={`w-full overflow-hidden rounded-full bg-white/5 ${className}`}>
      <div className="h-full rounded-full" style={{ width: `${w}%`, background: fill }} />
    </div>
  );
}

export function DateBadge({ iso }) {
  const { day, month } = dateParts(iso);
  return (
    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-white/10 bg-zinc-950/60">
      <span className="text-[10px] font-semibold uppercase text-blue-400">{month}</span>
      <span className="text-lg font-bold leading-none text-white">{day}</span>
    </div>
  );
}

export function Placement({ n }) {
  const medal = { 1: 'text-amber-300', 2: 'text-zinc-300', 3: 'text-orange-400' }[n] ?? 'text-zinc-500';
  return <span className={`w-8 shrink-0 text-center text-lg font-bold tabular-nums ${medal}`}>{n}</span>;
}

const GROUP_PT = { Leader: 'Líder', Character: 'Personagens', Event: 'Eventos', Stage: 'Stages', Other: 'Outras' };
const GROUP_TONE = {
  Leader: { text: 'text-amber-300', line: 'bg-amber-300/40' },
  Character: { text: 'text-sky-300', line: 'bg-sky-400/40' },
  Event: { text: 'text-fuchsia-300', line: 'bg-fuchsia-400/40' },
  Stage: { text: 'text-emerald-300', line: 'bg-emerald-400/40' },
  Other: { text: 'text-zinc-300', line: 'bg-zinc-500/40' },
};

/**
 * Grade de cartas da decklist, separada em Líder, Personagens, Eventos e Stages (por custo).
 * Cada grupo tem o título destacado e uma linha que vai até a última carta dele.
 */
export function DeckGrid({ deck, leader, cards }) {
  const groups = deckGroups(deck, leader, cards);
  return (
    <div className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-8">
      {groups.flatMap((g) => {
        const tone = GROUP_TONE[g.key];
        return g.cards.map((c, i) => {
          const last = i === g.cards.length - 1;
          return (
            <div key={c.code} className="min-w-0">
              <div className="relative mb-1.5 flex h-6 items-center">
                {/* linha do grupo: atravessa o espaço entre as cartas, menos depois da última */}
                <span className={`absolute left-0 top-1/2 h-px ${tone.line} ${last ? 'right-0' : '-right-2'}`} />
                {i === 0 && (
                  <span className={`relative z-10 whitespace-nowrap rounded-md bg-zinc-800 px-2 py-0.5 text-xs font-bold uppercase tracking-wide ring-1 ring-white/10 ${tone.text}`}>
                    {GROUP_PT[g.key]}
                    {g.key !== 'Leader' && <span className="ml-1.5 text-white">{g.count}</span>}
                  </span>
                )}
              </div>
              <CardTile code={c.code} qty={c.qty} cards={cards} highlight={c.code === leader} />
            </div>
          );
        });
      })}
    </div>
  );
}

export function CardTile({ code, qty, cards, highlight = false, caption }) {
  const [erro, setErro] = useState(false);
  return (
    <figure className="min-w-0">
      <div
        className={`relative aspect-[600/838] overflow-hidden rounded-lg bg-zinc-800 ${highlight ? 'ring-2 ring-amber-300' : 'ring-1 ring-white/10'}`}
        title={cards?.[code]?.name ?? code}
      >
        {!erro ? (
          <img src={cardImage(code, cards)} alt={cards?.[code]?.name ?? code} loading="lazy" onError={() => setErro(true)} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center p-1 text-center text-[10px] text-zinc-400">
            {cards?.[code]?.name ?? code}
          </div>
        )}
        {qty != null && (
          <span className="absolute bottom-1 right-1 flex h-6 min-w-6 items-center justify-center rounded-full border border-amber-300/80 bg-black/85 px-1.5 text-xs font-bold text-white">
            {qty}
          </span>
        )}
      </div>
      {caption && <figcaption className="mt-1 truncate text-center text-[11px] text-zinc-400">{caption}</figcaption>}
    </figure>
  );
}

const TYPE_PT = { Character: 'Personagens', Event: 'Eventos', Stage: 'Stages' };

function StatTitle({ children, extra }) {
  return (
    <div className="mb-3 flex items-baseline gap-2 text-sm font-semibold text-white">
      {children}
      {extra && <span className="font-normal text-zinc-400">{extra}</span>}
    </div>
  );
}

function StatRows({ rows }) {
  return (
    <div className="space-y-1.5 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline gap-3">
          <span className="w-6 text-right font-semibold tabular-nums text-white">{value}</span>
          <span className="text-zinc-400">{label}</span>
        </div>
      ))}
    </div>
  );
}

/** Curva de custo, cores, tipos e counter de uma decklist (sem o líder). */
export function DeckStats({ deck, leader, cards }) {
  const s = deckStats(deck, leader, cards);
  if (!s.total) return null;
  const maxCurve = Math.max(...s.curve, 1);
  const maxColor = Math.max(...s.colors.map((c) => c.count), 1);
  const BAR = 64; // altura máxima das barras, em px
  return (
    <div className="mt-4 grid gap-x-8 gap-y-5 rounded-xl border border-white/10 bg-zinc-950/60 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2.2fr)_auto_1fr_1fr]">
      <div className="min-w-0">
        <StatTitle extra={s.avgCost != null ? <>Custo médio <b className="text-white">{String(s.avgCost).replace('.', ',')}</b></> : null}>Curva de custo</StatTitle>
        <div className="flex items-end gap-1.5">
          {s.curve.map((n, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col items-center">
              <span className="mb-1 h-4 text-xs font-semibold tabular-nums text-zinc-200">{n || ''}</span>
              <div className="w-full max-w-5 rounded-t-sm bg-sky-500/80" style={{ height: n ? `${Math.max(4, (n / maxCurve) * BAR)}px` : '2px', opacity: n ? 1 : 0.25 }} />
              <span className="mt-1 text-[11px] tabular-nums text-zinc-500">{i === 10 ? '10+' : i}</span>
            </div>
          ))}
        </div>
      </div>
      {s.colors.length > 0 && (
        <div>
          <StatTitle>Cores</StatTitle>
          <div className="flex items-end gap-3">
            {s.colors.map((c) => (
              <div key={c.color} className="flex w-8 flex-col items-center" title={c.color}>
                <span className="mb-1 text-xs font-semibold tabular-nums text-zinc-200">{c.count}</span>
                <div className="w-6 rounded-t-sm" style={{ height: `${Math.max(4, (c.count / maxColor) * BAR)}px`, background: COLOR_HEX[c.color] ?? '#71717a' }} />
                <span className="mt-1.5 h-3 w-3 rounded-full" style={{ background: COLOR_HEX[c.color] ?? '#71717a' }} />
              </div>
            ))}
          </div>
        </div>
      )}
      <div>
        <StatTitle>Tipos</StatTitle>
        <StatRows rows={Object.keys(TYPE_PT).filter((k) => s.types[k]).map((k) => [TYPE_PT[k], s.types[k]])} />
      </div>
      <div>
        <StatTitle>Counter</StatTitle>
        <StatRows rows={[['+1000', s.counter.plus1000], ['+2000', s.counter.plus2000], ['Sem counter', s.counter.none]]} />
      </div>
      {s.unknown > 0 && <p className="text-xs text-zinc-500 sm:col-span-2 lg:col-span-4">{s.unknown} carta(s) sem dados no catálogo ficaram fora das contas.</p>}
    </div>
  );
}

export function EmptyState({ children }) {
  return <Panel className="p-8 text-center text-zinc-400">{children}</Panel>;
}

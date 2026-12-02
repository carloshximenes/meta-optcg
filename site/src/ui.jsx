// Componentes visuais reaproveitados pelas páginas.
import { useEffect, useState } from 'react';

/** Estado guardado na URL (#/rota?chave=valor), sem criar entrada nova no histórico. */
export function useQueryState(key, def) {
  const read = () => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get(key);
  const [value, setValue] = useState(() => read() ?? def);
  const set = (next) => {
    setValue(next);
    const [path, q = ''] = window.location.hash.slice(1).split('?');
    const params = new URLSearchParams(q);
    if (next == null || next === '' || next === def) params.delete(key);
    else params.set(key, next);
    const qs = params.toString();
    window.history.replaceState(window.history.state, '', `#${path}${qs ? `?${qs}` : ''}`);
  };
  return [value, set];
}
import { COLOR_HEX, cardImage, leaderColors, leaderName, dateParts } from './data.js';
import { deckGroups, deckStats } from './deck-stats.js';

export const Link = ({ to, className = '', children, ...rest }) => (
  <a href={`#${to}`} className={className} {...rest}>
    {children}
  </a>
);

/** Líderes favoritos, guardados só neste aparelho. */
const FAV_KEY = 'meta-optcg:favoritos';
const favListeners = new Set();
function readFavs() {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]');
  } catch {
    return [];
  }
}
export function useFavorites() {
  const [favs, setFavs] = useState(readFavs);
  useEffect(() => {
    const on = () => setFavs(readFavs());
    favListeners.add(on);
    return () => favListeners.delete(on);
  }, []);
  const toggle = (code) => {
    const next = favs.includes(code) ? favs.filter((c) => c !== code) : [...favs, code];
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(next));
    } catch {
      /* sem armazenamento: vale só nesta visita */
    }
    setFavs(next);
    favListeners.forEach((f) => f());
  };
  return [favs, toggle];
}

/* ── Ícones (traço 2px, 24×24) ── */
const ICONS = {
  meta: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  torneios: (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v3M8 21h8M9 17h6v4H9z" />
    </>
  ),
  lideres: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="1.5" />
      <path d="m8.5 9 2 2.5L12 8l1.5 3.5 2-2.5-.8 5H9.3l-.8-5Z" />
    </>
  ),
  back: <path d="M15 5 8 12l7 7" />,
  next: <path d="m9 5 7 7-7 7" />,
  out: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
  down: <path d="m6 9 6 6 6-6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
};

export function Icon({ name, className = 'h-5 w-5', filled = false }) {
  return (
    <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {ICONS[name]}
    </svg>
  );
}

export function Section({ title, aside, action, children, className = '' }) {
  return (
    <section className={`mt-9 ${className}`}>
      <div className="mb-3 flex items-end justify-between gap-3 border-b-2 border-ink pb-1.5">
        <h2 className="shrink-0 font-display text-[1.6rem] uppercase text-ink">{title}</h2>
        {aside && <span className="pb-0.5 text-right text-xs text-ink-3">{aside}</span>}
      </div>
      {children}
      {action && <div className="mt-2 flex justify-end">{action}</div>}
    </section>
  );
}

export const Panel = ({ className = '', children }) => <div className={`rounded-[2px] border-2 border-ink bg-sheet ${className}`}>{children}</div>;

export function MoreLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-band hover:underline">
      {children}
      <Icon name="next" className="h-4 w-4" />
    </Link>
  );
}

export function ColorDots({ code, cards }) {
  const cs = leaderColors(code, cards);
  return (
    <span className="inline-flex shrink-0 gap-0.5" aria-hidden>
      {(cs.length ? cs : ['#b5b5ad']).map((c, i) => (
        <span key={i} className="h-2.5 w-2.5 rounded-full border border-ink" style={{ background: c }} />
      ))}
    </span>
  );
}

/** Miniatura do líder: recorte do rosto na arte da carta. */
export function LeaderThumb({ code, cards, size = 'h-10 w-10' }) {
  const [erro, setErro] = useState(false);
  const cs = leaderColors(code, cards);
  if (!code || erro) {
    return (
      <div
        className={`${size} tone shrink-0 rounded-[2px] border-[1.5px] border-ink`}
        style={{ '--tone-a': cs[0] ?? '#9a9a92', '--tone-b': cs[1] ?? cs[0] ?? '#9a9a92' }}
      />
    );
  }
  return (
    <img
      src={cardImage(code, cards)}
      alt=""
      loading="lazy"
      onError={() => setErro(true)}
      className={`${size} shrink-0 rounded-[2px] border-[1.5px] border-ink bg-rule object-cover object-[50%_22%]`}
    />
  );
}

export function LeaderLabel({ code, cards, edition, small = false, showCode = true }) {
  const content = (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <ColorDots code={code} cards={cards} />
      <span className={`truncate font-semibold ${small ? 'text-sm' : ''}`}>{leaderName(code, cards)}</span>
      {code && showCode && <span className="shrink-0 text-xs text-ink-3">{code}</span>}
    </span>
  );
  return code ? (
    <Link to={`/${edition}/lider/${code}`} className="min-w-0 hover:underline">
      {content}
    </Link>
  ) : (
    content
  );
}

/**
 * Assinatura visual: medidor em retícula. A largura é o valor; os pontos têm a(s) cor(es) do líder.
 */
export function ToneMeter({ value, max = 1, colors = [], className = 'h-2.5' }) {
  const w = max > 0 && value > 0 ? Math.max(3, Math.min(100, (value / max) * 100)) : 0;
  const a = colors[0] ?? 'var(--color-ink-3)';
  return (
    <div className={`relative w-full ${className}`} aria-hidden>
      <div className="absolute inset-y-0 left-0 right-0 border-b border-rule" />
      {w > 0 && (
        <div
          className="tone tone-dense relative h-full rounded-[1px] border-[1.5px] border-ink"
          style={{ width: `${w}%`, '--tone-a': a, '--tone-b': colors[1] ?? a }}
        />
      )}
    </div>
  );
}

/** Número de destaque + rótulo pequeno. */
export function Figure({ value, label, strong = false, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <div className={`font-display text-2xl tabular-nums ${strong ? 'text-band' : 'text-ink'}`}>{value}</div>
      <div className="mt-0.5 text-xs text-ink-3">{label}</div>
    </div>
  );
}

export function DateBadge({ iso }) {
  const { day, month } = dateParts(iso);
  return (
    <div className="flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-[2px] border-2 border-ink bg-sheet">
      <span className="text-[0.75rem] font-bold uppercase leading-none text-band">{month}</span>
      <span className="font-display text-xl tabular-nums">{day}</span>
    </div>
  );
}

export function Placement({ n }) {
  const first = n === 1;
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] font-display text-xl tabular-nums ${first ? 'bg-mark text-ink' : n <= 4 ? 'text-ink' : 'text-ink-3'}`}
      aria-label={`${n}º lugar`}
    >
      {n}
    </span>
  );
}

const GROUP_PT = { Leader: 'Líder', Character: 'Personagens', Event: 'Eventos', Stage: 'Stages', Other: 'Outras' };

/**
 * Grade de cartas da decklist, separada em Líder, Personagens, Eventos e Stages (por custo).
 * Cada grupo abre com uma linha de título que atravessa a largura toda.
 */
export function DeckGrid({ deck, leader, cards }) {
  const groups = deckGroups(deck, leader, cards);
  return (
    <div className="grid grid-cols-4 gap-x-2 gap-y-2.5 sm:grid-cols-6 lg:grid-cols-8">
      {groups.flatMap((g) => [
        <div key={`h-${g.key}`} className="col-span-full mt-1.5 flex items-center gap-2 first:mt-0">
          <span className="font-display text-base uppercase">{GROUP_PT[g.key]}</span>
          {g.key !== 'Leader' && <span className="font-display text-base tabular-nums text-band">{g.count}</span>}
          <span className="h-[2px] flex-1 bg-ink" />
        </div>,
        ...g.cards.map((c) => <CardTile key={c.code} code={c.code} qty={c.qty} cards={cards} highlight={c.code === leader} />),
      ])}
    </div>
  );
}

export function CardTile({ code, qty, cards, highlight = false, caption }) {
  const [erro, setErro] = useState(false);
  const [ok, setOk] = useState(false);
  const name = cards?.[code]?.name ?? code;
  return (
    <figure className="min-w-0">
      <div
        className={`relative aspect-[600/838] overflow-hidden rounded-[3px] border-[1.5px] border-ink ${ok ? 'bg-ink' : 'tone'} ${highlight ? 'outline-[3px] outline-offset-1 outline-mark' : ''}`}
        style={{ '--tone-a': 'var(--color-rule)' }}
      >
        {!ok && !erro && (
          <span className="absolute inset-x-1 top-1/2 -translate-y-1/2 rounded-[2px] bg-sheet/90 px-1 py-0.5 text-center text-xs font-semibold leading-tight break-words text-ink-2">{name}</span>
        )}
        {!erro ? (
          <img src={cardImage(code, cards)} alt={name} loading="lazy" onLoad={() => setOk(true)} onError={() => setErro(true)} className={`relative h-full w-full object-cover ${ok ? '' : 'opacity-0'}`} />
        ) : (
          <div className="flex h-full items-center justify-center bg-sheet p-1 text-center text-xs leading-tight text-ink-2">{name}</div>
        )}
        {qty != null && (
          <span className="absolute bottom-0 right-0 flex h-6 min-w-6 items-center justify-center rounded-tl-[3px] bg-ink px-1.5 font-display text-base tabular-nums text-sheet">
            {qty}
          </span>
        )}
      </div>
      {caption && <figcaption className="mt-1 truncate text-center text-xs text-ink-2">{caption}</figcaption>}
    </figure>
  );
}

const TYPE_PT = { Character: 'Personagens', Event: 'Eventos', Stage: 'Stages' };

function StatTitle({ children, extra }) {
  return (
    <div className="mb-2.5 flex items-baseline gap-2">
      <span className="font-display text-base uppercase">{children}</span>
      {extra && <span className="text-xs text-ink-2">{extra}</span>}
    </div>
  );
}

function StatRows({ rows }) {
  return (
    <div className="space-y-1 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline gap-2.5">
          <span className="w-6 text-right font-display text-lg tabular-nums">{value}</span>
          <span className="text-ink-2">{label}</span>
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
  const BAR = 60; // altura máxima das barras, em px
  return (
    <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 border-t-2 border-ink pt-4 lg:grid-cols-[minmax(0,2.2fr)_auto_1fr_1fr]">
      <div className="col-span-2 min-w-0 lg:col-span-1">
        <StatTitle extra={s.avgCost != null ? <>custo médio <b className="text-ink">{String(s.avgCost).replace('.', ',')}</b></> : null}>Curva de custo</StatTitle>
        <div className="flex items-end gap-1">
          {s.curve.map((n, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col items-center">
              <span className="mb-0.5 h-4 text-xs font-bold tabular-nums">{n || ''}</span>
              {n ? (
                <div className="tone tone-dense w-full max-w-6 border-[1.5px] border-b-0 border-ink" style={{ height: `${Math.max(5, (n / maxCurve) * BAR)}px` }} />
              ) : (
                <div className="h-px w-full max-w-6" />
              )}
              <span className="w-full border-t-2 border-ink pt-0.5 text-center text-xs tabular-nums text-ink-2">{i === 10 ? '10+' : i}</span>
            </div>
          ))}
        </div>
      </div>
      {s.colors.length > 0 && (
        <div>
          <StatTitle>Cores</StatTitle>
          <div className="flex items-end gap-2">
            {s.colors.map((c) => (
              <div key={c.color} className="flex w-9 flex-col items-center">
                <span className="mb-0.5 text-xs font-bold tabular-nums">{c.count}</span>
                <div
                  className="tone tone-dense w-7 border-[1.5px] border-b-0 border-ink"
                  style={{ height: `${Math.max(5, (c.count / maxColor) * BAR)}px`, '--tone-a': COLOR_HEX[c.color] ?? '#71717a' }}
                />
                <span className="w-full border-t-2 border-ink pt-0.5 text-center text-xs text-ink-2">{COLOR_PT[c.color] ?? c.color}</span>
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
        <StatRows rows={[['+1000', s.counter.plus1000], ['+2000', s.counter.plus2000], ['sem counter', s.counter.none]]} />
      </div>
      {s.unknown > 0 && <p className="col-span-2 text-xs text-ink-3 lg:col-span-4">{s.unknown} carta(s) sem dados no catálogo ficaram fora das contas.</p>}
    </div>
  );
}

export const COLOR_PT = { Red: 'Verm.', Green: 'Verde', Blue: 'Azul', Purple: 'Roxo', Black: 'Preto', Yellow: 'Amar.' };

export function EmptyState({ children, action }) {
  return (
    <Panel className="px-5 py-8 text-center text-ink-2">
      <p>{children}</p>
      {action && <div className="mt-3">{action}</div>}
    </Panel>
  );
}

/** "Como ler os números": definições sempre visíveis no toque (sem depender de title). */
export function HowToRead({ cuts, small = 10, className = '' }) {
  return (
    <details className={`group mt-3 rounded-[2px] border-2 border-ink bg-sheet ${className}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 font-bold [&::-webkit-details-marker]:hidden">
        Como ler os números
        <Icon name="down" className="h-4 w-4 transition-transform group-open:rotate-180" />
      </summary>
      <dl className="grid gap-x-4 gap-y-2 border-t-2 border-ink px-3 py-3 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="font-bold">No top</dt>
        <dd className="text-ink-2">Vezes que o líder entrou no top cut publicado de um torneio.</dd>
        <dt className="font-bold">T32, T16, T8, T4</dt>
        <dd className="text-ink-2">
          Entradas até aquela colocação, contando só torneios que publicaram pelo menos esse número de colocações
          {cuts ? ` (${cuts.map(([n, c]) => `T${n}: ${c} ${c === 1 ? 'torneio' : 'torneios'}`).join(', ')})` : ''}. Por isso um corte maior pode ter número menor.
        </dd>
        <dt className="font-bold">Jogado</dt>
        <dd className="text-ink-2">Participações registradas. "n/d" quando o líder só aparece em torneios que não publicaram os líderes de todos.</dd>
        <dt className="font-bold">Conversão</dt>
        <dd className="text-ink-2">
          No top ÷ jogado, só nos torneios em que pelo menos 90% dos jogadores têm líder registrado. Com menos de {small} participações nessa base, aparece como
          "(base N)" em vermelho e vai para o fim quando a lista é ordenada por conversão.
        </dd>
        <dt className="font-bold">% do top</dt>
        <dd className="text-ink-2">Fatia das vagas de top cut da edição que o líder ocupou.</dd>
      </dl>
    </details>
  );
}

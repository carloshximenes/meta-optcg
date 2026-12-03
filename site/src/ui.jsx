// Componentes visuais reaproveitados pelas páginas.
import { useEffect, useId, useRef, useState } from 'react';
import { CardZoom } from './card-zoom.jsx';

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
  ranked: <><path d="M4 20h16M6 20v-6h4v6M10 20V8h4v12M14 20v-9h4v9" /><path d="m10 4 2-2 2 2" /></>,
  oplay: <><circle cx="12" cy="12" r="9" /><path d="M9 8v8l6-4-6-4Z" /></>,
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

export function Section({ id, title, aside, action, children, className = '' }) {
  return (
    <section id={id} className={`mt-9 scroll-mt-20 ${className}`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2">
        <h2 className="shrink-0 font-display text-title text-ink">{title}</h2>
        {aside && <span className="text-meta text-ink-3">{aside}</span>}
      </div>
      {children}
      {action && <div className="mt-2 flex justify-end">{action}</div>}
    </section>
  );
}

/** Componentes do design system OPlay, com as cores do Meta OPTCG. Ver docs/design-system.md. */
export const ds = {
  buttonOutline: 'inline-flex items-center justify-center gap-1.5 rounded-full border border-accent px-3 py-1 text-meta font-medium text-accent transition-colors hover:bg-accent hover:text-paper',
  buttonGhost: 'inline-flex items-center justify-center gap-1.5 rounded-full border border-line px-3 py-1 text-meta font-medium text-ink-2 transition-colors hover:border-accent hover:text-ink',
  segmented: 'inline-flex max-w-full overflow-x-auto rounded-full border border-line p-0.5 text-label',
  segment: (on) => `shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 transition-colors max-sm:min-h-9 ${on ? 'bg-accent font-medium text-paper' : 'text-ink-2 hover:text-ink'}`,
  tabList: 'flex min-w-0 gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]',
  tab: (on) => `relative -mb-px inline-flex shrink-0 rounded-t-box px-3 py-2.5 text-ui sm:px-4 ${on ? 'border border-b-0 border-line bg-sheet font-medium text-ink' : 'border border-transparent text-ink-2 hover:bg-sheet-2 hover:text-ink'}`,
  chip: (on) => `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-meta font-medium transition-colors ${on ? 'border-accent bg-accent/12 text-ink' : 'border-line bg-sheet text-ink-2 hover:border-ink-3'}`,
  card: 'rounded-box border border-line bg-sheet',
  control: 'rounded-box border border-line bg-sheet text-ink hover:border-accent',
  sectionHead: 'mb-3 flex items-center gap-2 border-b border-line pb-1.5',
  sectionTitle: 'text-label font-semibold uppercase tracking-[0.08em] text-ink',
};

export function Tabs({ tabs, label, idPrefix, renderPanel, focusPanel = false }) {
  const [selected, setSelected] = useState(tabs[0].id);
  const refs = useRef([]);
  const onKeyDown = (event, index) => {
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    setSelected(tabs[next].id);
    refs.current[next]?.focus();
  };
  return (
    <>
      <div role="tablist" aria-label={label} className={`mt-5 pt-2 ${ds.tabList}`}>
        {tabs.map((item, index) => (
          <button key={item.id} id={`${idPrefix}-tab-${item.id}`} type="button" role="tab"
            aria-selected={selected === item.id} aria-controls={`${idPrefix}-panel-${item.id}`}
            tabIndex={selected === item.id ? 0 : -1} ref={(element) => { refs.current[index] = element; }}
            onClick={() => setSelected(item.id)} onKeyDown={(event) => onKeyDown(event, index)}
            className={ds.tab(selected === item.id)}>{item.label}</button>
        ))}
      </div>
      {tabs.map((item) => (
        <div key={item.id} id={`${idPrefix}-panel-${item.id}`} role="tabpanel"
          aria-labelledby={`${idPrefix}-tab-${item.id}`} hidden={selected !== item.id}
          tabIndex={focusPanel && selected === item.id ? 0 : undefined}>
          {selected === item.id && renderPanel(item.id)}
        </div>
      ))}
    </>
  );
}

/** Seção recolhível: o rótulo é um botão com aria-expanded; aberta por padrão. */
export function Block({ title, aside, children, className = '', defaultOpen = true, id, heading: Heading = 'h3', open: controlledOpen, onOpenChange }) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const contentId = useId();
  return (
    <section id={id} className={`mt-8 ${className}`}>
      <div className={ds.sectionHead}>
        <Heading className="min-w-0">
          <button type="button" aria-expanded={open} aria-controls={contentId} onClick={() => {
            if (controlledOpen == null) setInternalOpen(!open);
            else onOpenChange(!open);
          }}
            className={`group flex min-h-9 items-center gap-2 text-left ${ds.sectionTitle} hover:text-accent`}>
            <span aria-hidden="true" className="h-3.5 w-1 shrink-0 rounded-full bg-accent" />{title}
            <Icon name="down" className={`h-3.5 w-3.5 shrink-0 text-ink-3 transition-transform group-hover:text-accent ${open ? 'rotate-180' : ''}`} />
          </button>
        </Heading>
        {aside && <span className="ml-auto text-meta text-ink-3">{aside}</span>}
      </div>
      <div id={contentId} hidden={!open}>{children}</div>
    </section>
  );
}

export const Panel = ({ className = '', children }) => <div className={`${ds.card} ${className}`}>{children}</div>;

export function DeckListRow({ identity, open, onToggle, hasDeck = true, actionLabel, footer, children }) {
  return (
    <div className="border-b border-line last:border-0">
      <div className="flex items-center gap-2.5 px-3 py-2">
        {identity}
        {hasDeck ? (
          <button type="button" onClick={onToggle} aria-expanded={open} aria-label={actionLabel}
            className={`shrink-0 ${open ? ds.buttonGhost : ds.buttonOutline}`}>
            {open ? 'Fechar' : 'Ver lista'}
          </button>
        ) : <span className="shrink-0 text-meta text-ink-3">sem lista</span>}
      </div>
      {open && (
        <div className="px-3 pb-4 pt-1">
          {children}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {footer || <span />}
            <button type="button" onClick={onToggle} className={ds.buttonGhost}>Fechar lista</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function MoreLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex min-h-11 items-center gap-1 text-ui font-semibold text-accent hover:underline">
      {children}
      <Icon name="next" className="h-4 w-4" />
    </Link>
  );
}

export function ColorDots({ code, cards }) {
  const cs = leaderColors(code, cards);
  return (
    <span className="inline-flex shrink-0 gap-0.5" aria-hidden>
      {(cs.length ? cs : ['var(--color-ink-3)']).map((c, i) => (
        <span key={i} className={`h-2.5 w-2.5 rounded-full ring-1 ${c === COLOR_HEX.Black ? 'ring-white/60' : 'ring-white/20'}`} style={{ background: c }} />
      ))}
    </span>
  );
}

const leaderSquares = new Set(__LEADER_SQUARES__);
export const nextLeaderImage = (stage) => (stage === 'local' ? 'card' : 'fallback');

function LeaderThumbImage({ code, cards, local, card, size }) {
  const [stage, setStage] = useState(local ? 'local' : 'card');
  if (stage === 'fallback') {
    return <div className={`${size} shrink-0 rounded-lg border border-line`} style={{ background: splitFill(leaderColors(code, cards), 'var(--color-sheet-2)') }} />;
  }
  return (
    <img src={stage === 'local' ? local : card} alt="" loading="lazy"
      onError={() => setStage(nextLeaderImage(stage))}
      className={`${size} shrink-0 rounded-lg border border-line bg-sheet-2 object-cover object-[50%_22%]`} />
  );
}

export function LeaderThumb({ code, cards, size = 'h-10 w-10' }) {
  const local = code && leaderSquares.has(code) ? `${import.meta.env.BASE_URL}images/leaders/squares/${encodeURIComponent(code)}.webp` : null;
  const card = code ? cardImage(code, cards) : null;
  if (!code) return <div className={`${size} shrink-0 rounded-lg border border-line bg-sheet-2`} />;
  return <LeaderThumbImage key={JSON.stringify([code, local, card])} code={code} cards={cards} local={local} card={card} size={size} />;
}

export function ChartLeaderLabel({ code, cards, edition }) {
  const content = (
    <span className="block min-w-0">
      <span className="flex min-w-0 items-center gap-1.5">
        <ColorDots code={code} cards={cards} />
        <span className="truncate font-semibold">{leaderName(code, cards)}</span>
      </span>
      {code && <span className="block truncate text-meta text-ink-3">{code}</span>}
    </span>
  );
  return code ? <Link to={`/${edition}/lider/${code}`} className="block min-w-0 hover:underline">{content}</Link> : content;
}

export function LeaderLabel({ code, cards, edition, small = false, showCode = true }) {
  const content = (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <ColorDots code={code} cards={cards} />
      <span className={`truncate font-semibold ${small ? 'text-data' : ''}`}>{leaderName(code, cards)}</span>
      {code && showCode && <span className="shrink-0 text-meta text-ink-3">{code}</span>}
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

/** Uma ou duas cores do líder, lado a lado (sem degradê). */
export function splitFill(cs, fallback = 'var(--color-ink-3)') {
  if (!cs?.length) return fallback;
  if (cs.length === 1) return cs[0];
  return `linear-gradient(90deg, ${cs[0]} 50%, ${cs[1]} 50%)`;
}

/**
 * Medidor do ranking. A largura é o valor; os pontos têm a(s) cor(es) do líder.
 */
export function ToneMeter({ value, max = 1, colors = [], className = 'h-2.5' }) {
  const w = max > 0 && value > 0 ? Math.max(3, Math.min(100, (value / max) * 100)) : 0;
  const a = colors[0] ?? 'var(--color-ink-3)';
  return (
    <div className={`relative w-full ${className}`} aria-hidden>
      <div className="absolute inset-0 rounded-full bg-white/[0.06]" />
      {w > 0 && <div className={`relative h-full rounded-full ${colors.includes(COLOR_HEX.Black) ? 'ring-1 ring-inset ring-white/60' : ''}`} style={{ width: `${w}%`, background: splitFill(colors.length ? colors : [a]) }} />}
    </div>
  );
}

export function LeaderMeter({ value, max = 1, colors = [], className = 'h-2.5' }) {
  const ratio = Number.isFinite(value) && Number.isFinite(max) && max > 0 ? value / max : 0;
  const width = Math.max(0, Math.min(1, ratio)) * 100;
  const background = colors.length > 1 ? `linear-gradient(90deg, ${colors[0]}, ${colors[1]})` : colors[0] ?? 'var(--color-ink-3)';
  return (
    <div className={`relative w-full ${className}`} aria-hidden>
      <div className="absolute inset-0 rounded-full bg-white/[0.06]" />
      {width > 0 && <div className={`relative h-full rounded-full ${colors.includes(COLOR_HEX.Black) ? 'ring-1 ring-inset ring-white/60' : ''}`} style={{ width: `${width}%`, background }} />}
    </div>
  );
}

export function Figure({ value, label, detail, valueClassName = 'text-ink', className = '' }) {
  return (
    <div className={`${ds.card} min-w-0 px-3 py-2 ${className}`}>
      <p className="text-meta text-ink-3">{label}</p>
      <p className={`mt-1 font-display text-figure tabular-nums ${valueClassName}`}>{value}</p>
      {detail != null && <p className="text-meta text-ink-2">{detail}</p>}
    </div>
  );
}

export function DateBadge({ iso }) {
  const { day, month } = dateParts(iso);
  return (
    <div className="flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-box border border-line bg-sheet">
      <span className="text-tiny font-semibold uppercase leading-none text-ink-3">{month}</span>
      <span className="font-display text-rank tabular-nums">{day}</span>
    </div>
  );
}

export function Placement({ n }) {
  const first = n === 1;
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-rank tabular-nums ${first ? 'bg-mark text-paper' : n <= 4 ? 'text-ink' : 'text-ink-3'}`}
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
          <span className="text-label font-semibold text-ink-2">{GROUP_PT[g.key]}</span>
          {g.key !== 'Leader' && <span className="rounded-md bg-white/[0.08] px-1.5 text-meta font-bold tabular-nums text-ink">{g.count}</span>}
          <span className="h-px flex-1 bg-line" />
        </div>,
        ...g.cards.map((c) => <CardTile key={c.code} code={c.code} qty={c.qty} cards={cards} highlight={c.code === leader} />),
      ])}
    </div>
  );
}

/** Pontos de quebra naturais em nomes de carta (depois de "." e "&", antes de "("). */
const breakable = (name) => String(name).replace(/([.&])/g, '$1\u200b').replace(/\(/g, '\u200b(');

export function CardTile({ code, qty, cards, highlight = false, caption }) {
  const [erro, setErro] = useState(false);
  const [ok, setOk] = useState(false);
  const name = cards?.[code]?.name ?? code;
  return (
    <figure className="min-w-0">
      <CardZoom src={cardImage(code, cards)} name={name} code={code}
        className={`relative block w-full aspect-[600/838] cursor-zoom-in overflow-hidden rounded-lg border border-line ${ok ? 'bg-paper' : 'bg-sheet-2'} ${highlight ? 'outline-[3px] outline-offset-1 outline-mark' : ''}`}
      >
        {!ok && !erro && (
          <span className="absolute inset-x-1 top-1/2 -translate-y-1/2 px-0.5 text-center text-meta font-semibold leading-tight text-ink-2 [overflow-wrap:anywhere]">
            {breakable(name)}
            <span className="mt-0.5 block font-normal text-ink-3">{code}</span>
          </span>
        )}
        {!erro ? (
          <img src={cardImage(code, cards)} alt={name} loading="lazy" onLoad={() => setOk(true)} onError={() => setErro(true)} className={`relative h-full w-full object-cover ${ok ? '' : 'opacity-0'}`} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center bg-sheet p-1 text-center text-meta leading-tight text-ink-2 [overflow-wrap:anywhere]">
            {breakable(name)}
            <span className="mt-0.5 text-ink-3">{code}</span>
          </div>
        )}
        {qty != null && (
          <span className="absolute bottom-0 right-0 flex h-6 min-w-6 items-center justify-center rounded-tl-lg bg-paper/90 px-1.5 font-display text-data tabular-nums text-ink">
            {qty}
          </span>
        )}
      </CardZoom>
      {caption && <figcaption className="mt-1 truncate text-center text-meta text-ink-2">{caption}</figcaption>}
    </figure>
  );
}

export function CardArt({ code, name, cards, className = '' }) {
  const [error, setError] = useState(false);
  const base = `block aspect-[600/838] w-full rounded-md ${className}`;
  if (error) return <span className={`${base} flex items-center justify-center border border-line bg-sheet-2 p-1 text-center text-micro leading-tight text-ink-2 [overflow-wrap:anywhere]`}>{name}</span>;
  const src = cardImage(code, cards);
  return <CardZoom src={src} name={name} code={code} className="block w-full cursor-zoom-in">
    <img src={src} alt={name} loading="lazy" decoding="async" draggable={false}
      onError={() => setError(true)} className={`${base} select-none bg-sheet-2 object-cover`} />
  </CardZoom>;
}

const cardStatsNumber = new Intl.NumberFormat('pt-BR');

export function CardStatsTile({ code, name, cards, usage, usageLabel, distribution, average }) {
  const copies = [1, 2, 3, 4].map((n) => distribution?.find(([count]) => count === n)?.[1] ?? 0);
  const max = Math.max(...copies);
  return (
    <li title={`${name} (${code}) · em ${usage} ${usageLabel}`} className="overflow-hidden rounded-box border border-line bg-sheet transition-colors hover:border-accent">
      <div className="relative">
        <CardArt code={code} name={name} cards={cards} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-1 rounded-b-md bg-black/65 px-1.5 py-1 backdrop-blur-[2px]">
          <span className="text-ui font-medium leading-none tabular-nums text-white">{usage}</span>
          <span className="text-meta font-medium leading-none text-white/80">{usageLabel}</span>
        </div>
      </div>
      <div className="px-1.5 pb-1.5 pt-1">
        <p className="truncate text-meta leading-tight text-ink">{name}</p>
        <p className="text-meta font-medium leading-tight text-ink-3">{code}</p>
        {average != null && <p className="text-meta leading-tight text-ink-2">{average} cópias em média</p>}
        {distribution ? <div role="img" aria-label={`Cópias por deck: ${distribution.map(([count, decks]) => `${count}× em ${cardStatsNumber.format(decks)}`).join(', ')}`}>
          <div className="mt-1.5 flex h-8 items-end gap-[2px]">
            {copies.map((count, i) => <span key={i} className={`flex-1 rounded-t-[2px] ${count === max && max > 0 ? 'bg-accent' : count ? 'bg-accent/32' : 'bg-line'}`}
              style={{ height: count ? `${Math.max(count / max * 100, 6)}%` : '2px' }} />)}
          </div>
          <div aria-hidden="true" className="mt-0.5 flex gap-[2px] text-meta font-medium leading-none text-ink-3">
            {[1, 2, 3, 4].map((n) => <span key={n} className="flex-1 text-center tabular-nums">{n}</span>)}
          </div>
        </div> : <p className="mt-1 text-meta text-ink-3">Distribuição de cópias indisponível</p>}
      </div>
    </li>
  );
}

const TYPE_PT = { Character: 'Personagens', Event: 'Eventos', Stage: 'Stages' };

function StatTitle({ children, extra }) {
  return (
    <div className="mb-2.5 flex items-baseline gap-2">
      <span className="text-label font-semibold text-ink-2">{children}</span>
      {extra && <span className="text-meta text-ink-2">{extra}</span>}
    </div>
  );
}

function StatRows({ rows }) {
  return (
    <div className="space-y-1 text-data">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline gap-2.5">
          <span className="w-6 text-right font-display text-rank tabular-nums">{value}</span>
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
    <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-4 lg:grid-cols-[minmax(0,2.2fr)_auto_1fr_1fr]">
      <div className="col-span-2 min-w-0 lg:col-span-1">
        <StatTitle extra={s.avgCost != null ? <>custo médio <b className="text-ink">{String(s.avgCost).replace('.', ',')}</b></> : null}>Curva de custo</StatTitle>
        <div className="flex items-end gap-1">
          {s.curve.map((n, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col items-center">
              <span className="mb-0.5 h-4 text-meta font-bold tabular-nums">{n || ''}</span>
              {n ? (
                <div className="w-full max-w-6 rounded-t-md bg-accent/80" style={{ height: `${Math.max(5, (n / maxCurve) * BAR)}px` }} />
              ) : (
                <div className="h-px w-full max-w-6" />
              )}
              <span className="w-full border-t border-line pt-0.5 text-center text-meta tabular-nums text-ink-2">{i === 10 ? '10+' : i}</span>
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
                <span className="mb-0.5 text-meta font-bold tabular-nums">{c.count}</span>
                <div
                  className={`w-7 rounded-t-md ${c.color === 'Black' ? 'ring-1 ring-inset ring-white/60' : ''}`}
                  style={{ height: `${Math.max(5, (c.count / maxColor) * BAR)}px`, background: COLOR_HEX[c.color] ?? '#71717a' }}
                />
                <span className="w-full border-t border-line pt-0.5 text-center text-meta text-ink-2">{COLOR_PT[c.color] ?? c.color}</span>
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
      {s.unknown > 0 && <p className="col-span-2 text-meta text-ink-3 lg:col-span-4">{s.unknown} carta(s) sem dados no catálogo ficaram fora das contas.</p>}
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
    <details className={`group mt-6 ${className}`}>
      <summary className={`flex min-h-9 cursor-pointer list-none items-center gap-2 border-b border-line pb-1.5 ${ds.sectionTitle} [&::-webkit-details-marker]:hidden`}>
        Como ler os números
        <Icon name="down" className="h-3.5 w-3.5 text-ink-3 transition-transform group-open:rotate-180" />
      </summary>
      <dl className={`mt-3 grid gap-x-4 gap-y-2 px-3 py-3 text-data sm:grid-cols-[auto_1fr] ${ds.card}`}>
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
          "amostra pequena" e vai para o fim quando a lista é ordenada por conversão.
        </dd>
        <dt className="font-bold">% do top</dt>
        <dd className="text-ink-2">Fatia das vagas de top cut da edição que o líder ocupou.</dd>
      </dl>
    </details>
  );
}

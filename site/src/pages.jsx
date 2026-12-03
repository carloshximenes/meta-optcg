// Páginas do site: Meta (início), Torneios, Torneio, Líderes e Líder.
import { useMemo } from 'react';
export { Ranked } from './ranked.jsx';
export { Oplay } from './oplay.jsx';

const OFFICIAL = new Set(['Large Official Event', 'Small Official Event']);

/** Ranking recalculado a partir dos resultados (para o filtro de oficiais). */
function rankFrom(tournaments, stats) {
  const byCode = new Map((stats.leaders ?? []).map((l) => [l.leader, l]));
  const m = new Map();
  for (const t of tournaments) {
    for (const r of t.results) {
      if (!r.leader) continue;
      const e = m.get(r.leader) ?? { leader: r.leader, name: byCode.get(r.leader)?.name, topCut: 0, top8: 0, wins: 0, conversion: undefined };
      e.topCut += 1;
      if (t.results.length >= 8 && r.placement <= 8) e.top8 += 1;
      if (r.placement === 1) e.wins += 1;
      m.set(r.leader, e);
    }
  }
  return [...m.values()];
}
import { EVENT_PT, SMALL_SAMPLE, dateBR, leaderColors, leaderName, metaShare, pct, since } from './data.js';
import {
  CardTile, ChartLeaderLabel, DateBadge, DeckGrid, DeckStats, EmptyState, Figure, HowToRead, Icon, LeaderLabel, LeaderMeter, LeaderThumb, Link, MoreLink, Panel, Placement, Section, ColorDots, useQueryState, useFavorites,
} from './ui.jsx';

const nf = new Intl.NumberFormat('pt-BR');
/** Quantos torneios publicaram cada corte (T32, T16, T8, T4). */
const cutCounts = (tournaments) => [32, 16, 8, 4].map((n) => [n, tournaments.filter((t) => t.results.length >= n).length]);
/** "Outros" (líder desconhecido) sempre por último. */
const othersLast = (rows) => [...rows].sort((a, b) => (a.leader == null) - (b.leader == null));
const played = (l) => (l.participations ? nf.format(l.participations) : 'n/d');
const winnerOf = (t) => t.results.find((r) => r.placement === 1) ?? t.results[0];

function EventTag({ type }) {
  if (!type || !EVENT_PT[type]) return null;
  const tone =
    type === 'Large Official Event' ? 'bg-white/[0.14] text-ink' : type === 'Small Official Event' ? 'bg-white/[0.08] text-ink-2' : 'border border-line text-ink-3';
  return <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${tone}`}>{EVENT_PT[type]}</span>;
}

function Conversion({ l }) {
  if (l.conversion === undefined) return <span>títulos <b className="text-ink">{l.wins}</b></span>;
  if (l.conversion == null) return <span className="text-ink-3">sem base</span>;
  const small = l.participationsBase < SMALL_SAMPLE;
  return (
    <span title={`${l.participationsBase} participações em torneios com dados completos`}>
      conv. <b className="text-ink">{pct(l.conversion, 1)}</b>
      {small && <span className="ml-1 text-ink-3">· amostra pequena</span>}
    </span>
  );
}

/* ───────────────────────────── Ranking ───────────────────────────── */

/** Linha do ranking de líderes: posição, rosto, nome, medidor em retícula e o número que manda. */
function LeaderRow({ l, rank, cards, edition, value, valueLabel, meter, meterMax, fav = false, labelInHeader = false }) {
  const colors = leaderColors(l.leader, cards);
  return (
    <Link to={`/${edition}/lider/${l.leader}`} className="group flex items-center gap-2.5 px-3 py-2.5 hover:bg-sheet-2 max-[375px]:gap-1.5 max-[375px]:px-2">
      <span className={`w-5 shrink-0 text-center font-display text-xl tabular-nums max-[375px]:w-4 ${rank === 1 ? 'text-mark' : 'text-ink-2'}`}>{rank}</span>
      <LeaderThumb code={l.leader} cards={cards} size="h-11 w-11 max-[375px]:h-9 max-[375px]:w-9" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <ColorDots code={l.leader} cards={cards} />
            <span className="truncate font-bold group-hover:underline">{l.name ?? leaderName(l.leader, cards)}</span>
            {fav && <Icon name="star" filled className="h-4 w-4 shrink-0 text-accent" />}
          </div>
          <div className="flex shrink-0 items-baseline gap-1">
            <span className="font-display text-[1.7rem] leading-none tabular-nums max-[375px]:text-xl">{value}</span>
            <span className={labelInHeader ? 'sr-only' : 'whitespace-nowrap text-xs text-ink-3'}>{valueLabel}</span>
          </div>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
          <span className="shrink-0 text-ink-3">{l.leader}</span>
          <span className="truncate text-ink-2">T8 <b className="text-ink">{l.top8 ?? '—'}</b> · <Conversion l={l} /></span>
        </div>
        <LeaderMeter value={meter} max={meterMax} colors={colors} className="mt-1.5 h-2.5" />
      </div>
    </Link>
  );
}

/* ───────────────────────────── Meta (início) ───────────────────────────── */

function metaReport(stats, share, tournaments, cards) {
  const leaders = stats.leaders ?? [];
  if (!leaders.length || !share.rows.length) return [];
  const top3 = share.rows.filter((r) => r.leader).slice(0, 3);
  const maisTop = [...leaders].sort((a, b) => b.topCut - a.topCut)[0];
  const maisTitulos = [...leaders].sort((a, b) => b.wins - a.wins)[0];
  const conv = leaders.filter((l) => l.conversion != null && l.participationsBase >= SMALL_SAMPLE).sort((a, b) => b.conversion - a.conversion)[0];
  const n = (c) => leaderName(c, cards);
  const out = [
    `Em ${tournaments.length} torneios da ${stats.format}, foram registradas ${nf.format(share.total)} participações. ${n(top3[0]?.leader)} é o líder mais jogado (${pct(top3[0]?.share, 1)}), seguido de ${top3
      .slice(1)
      .map((r) => `${n(r.leader)} (${pct(r.share, 1)})`)
      .join(' e ')}.`,
    `${n(maisTop.leader)} é quem mais chega ao top cut (${maisTop.topCut} vezes)${maisTitulos.wins ? `, e ${maisTitulos.leader === maisTop.leader ? 'também lidera em títulos' : `${n(maisTitulos.leader)} lidera em títulos`} (${maisTitulos.wins}).` : '.'}`,
  ];
  if (conv) {
    out.push(
      `Para treinar, olhe a conversão: entre os líderes com pelo menos ${SMALL_SAMPLE} participações nos torneios com dados completos, ${n(conv.leader)} converte melhor: ${pct(conv.conversion, 1)} das vezes em que foi jogado, chegou ao top.`,
    );
  }
  return out;
}

export function Dashboard({ edition, cards, data }) {
  const { stats } = data;
  const [scope, setScope] = useQueryState('eventos', 'todos');
  const [favs] = useFavorites();
  const official = scope === 'oficiais';
  const tournaments = useMemo(() => (official ? data.tournaments.filter((t) => OFFICIAL.has(t.eventType)) : data.tournaments), [data.tournaments, official]);
  const share = useMemo(() => metaShare(tournaments, 10), [tournaments]);
  const ranking = useMemo(
    () => (official ? rankFrom(tournaments, stats) : [...(stats.leaders ?? [])]).sort((a, b) => b.topCut - a.topCut || (b.top8 ?? 0) - (a.top8 ?? 0)),
    [official, tournaments, stats],
  );
  const mine = ranking.filter((l) => favs.includes(l.leader));
  const topTotal = ranking.reduce((s, l) => s + l.topCut, 0);
  const top = ranking.slice(0, 8);
  const latest = tournaments[0];
  const report = official ? [] : metaReport(stats, share, tournaments, cards);
  const checked = since(data.checkedAt);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-10">
      <div>
        <h1 className="font-display text-[2.4rem]">
          Meta agora <span className="text-accent">{edition}</span>
        </h1>
        <p className="mt-1.5 text-sm text-ink-2">
          {nf.format(tournaments.length)} torneios até {dateBR(data.lastDate)} · {nf.format(topTotal)} vagas de top cut
          {checked && <> · conferido {checked}</>}
        </p>

        <div className="mt-3">
          <Chips
            options={[
              { key: 'todos', label: 'Todos os torneios' },
              { key: 'oficiais', label: 'Só oficiais' },
            ]}
            value={scope}
            onChange={setScope}
            label="Quais torneios contar"
          />
        </div>
        {official && !tournaments.length ? (
          <EmptyState action={<button type="button" onClick={() => setScope('todos')} className="font-bold text-accent underline">Contar todos</button>}>
            Nenhum torneio oficial publicado nesta edição ainda.
          </EmptyState>
        ) : (
        <Panel className="mt-3 overflow-hidden">
          <div className="flex items-center justify-between border-b border-line bg-sheet-2 px-3 py-2 text-xs font-bold text-ink-2">
            <span>Ranking do top</span>
            <span>Vagas (%)</span>
          </div>
          <ol aria-label="Ranking de líderes" className="divide-y divide-line">
            {top.map((l, i) => (
              <li key={l.leader}>
                <LeaderRow
                  l={l}
                  rank={i + 1}
                  cards={cards}
                  edition={edition}
                  value={pct(topTotal ? l.topCut / topTotal : 0)}
                  valueLabel="das vagas"
                  labelInHeader
                  meter={l.topCut}
                  meterMax={topTotal}
                />
              </li>
            ))}
          </ol>
        </Panel>
        )}
        {mine.length > 0 && (
          <Section title="Seus líderes" aside="favoritos deste aparelho" className="mt-6">
            <Panel className="divide-y divide-line">
              {mine.map((l) => (
                <LeaderRow
                  key={l.leader}
                  l={l}
                  rank={ranking.indexOf(l) + 1}
                  cards={cards}
                  edition={edition}
                  value={pct(topTotal ? l.topCut / topTotal : 0)}
                  valueLabel="das vagas"
                  meter={l.topCut}
                  meterMax={topTotal}
                />
              ))}
            </Panel>
          </Section>
        )}
        <div className="flex justify-end">
          <MoreLink to={`/${edition}/lideres`}>Todos os líderes</MoreLink>
        </div>
        <HowToRead cuts={cutCounts(tournaments)} small={SMALL_SAMPLE} className="mt-1" />

        {report.length > 0 && (
          <Section title="Leitura do meta">
            <div className="max-w-prose space-y-3 text-[0.95rem] leading-relaxed text-pretty text-ink-2">
              {report.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </Section>
        )}
      </div>

      <div>
        {latest && (
          <Section title="Último torneio" className="lg:mt-1">
            <TournamentRow t={latest} edition={edition} cards={cards} />
          </Section>
        )}

        <Section title="Mais jogados" aside={`${nf.format(share.total)} participações`}>
          <Panel className="divide-y divide-line">
            {share.rows.map((r, i) => (
              <div key={r.leader ?? 'outros'} className="flex items-center gap-2.5 px-3 py-2">
                <span className="w-5 shrink-0 text-right font-display text-lg tabular-nums text-ink-2">{r.leader ? i + 1 : ''}</span>
                <LeaderThumb code={r.leader} cards={cards} size="h-11 w-11" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <ChartLeaderLabel code={r.leader} cards={cards} edition={edition} />
                    <span className="shrink-0 tabular-nums text-ink-2">
                      {nf.format(r.count)} · <b className="text-ink">{pct(r.share, 1)}</b>
                    </span>
                  </div>
                  <LeaderMeter value={r.share} colors={leaderColors(r.leader, cards)} className="mt-1 h-2" />
                </div>
              </div>
            ))}
          </Panel>
        </Section>

        <Section title="Torneios recentes">
          <div className="space-y-2">
            {tournaments.slice(1, 6).map((t) => (
              <TournamentRow key={t.id} t={t} edition={edition} cards={cards} />
            ))}
          </div>
          <div className="flex justify-end">
            <MoreLink to={`/${edition}/torneios`}>Todos os torneios</MoreLink>
          </div>
        </Section>
      </div>
    </div>
  );
}

/* ───────────────────────────── Torneios ───────────────────────────── */

function TournamentRow({ t, edition, cards }) {
  const w = winnerOf(t);
  return (
    <Link to={`/${edition}/torneio/${t.id}`} className="group flex gap-3 rounded-xl border border-line bg-sheet p-3 hover:bg-sheet-2">
      <DateBadge iso={t.date} />
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 font-bold leading-snug group-hover:underline">{t.name}</div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-2">
          <EventTag type={t.eventType} />
          <span>{t.players ? `${nf.format(t.players)} jogadores` : 'jogadores n/d'}</span>
          <span aria-hidden>·</span>
          <span>Top {t.results.length}</span>
        </div>
        {w && (
          <div className="mt-2 flex min-w-0 items-center gap-2 text-sm">
            <LeaderThumb code={w.leader} cards={cards} size="h-7 w-7" />
            <Icon name="torneios" className="h-4 w-4 shrink-0 text-mark" />
            <span className="truncate">
              <b>{w.player}</b> <span className="text-ink-2">· {leaderName(w.leader, cards)}</span>
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

const TYPE_FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'Large Official Event', label: 'Oficial grande' },
  { key: 'Small Official Event', label: 'Oficial pequeno' },
  { key: 'Unofficial Event', label: 'Não oficial' },
];

function Chips({ options, value, onChange, label }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4" role="group" aria-label={label}>
      <div className="flex w-max gap-2">
        {options.map((o) => {
          const on = value === o.key;
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.key)}
              className={`min-h-11 whitespace-nowrap rounded-xl border border-line px-3 text-sm font-bold ${on ? 'bg-accent text-paper' : 'bg-sheet text-ink hover:bg-sheet-2'}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PageTitle({ children, sub }) {
  return (
    <div>
      <h1 className="font-display text-[2.2rem]">{children}</h1>
      {sub && <p className="mt-1 text-sm text-pretty text-ink-2">{sub}</p>}
    </div>
  );
}

export function Tournaments({ edition, cards, data }) {
  const [type, setType] = useQueryState('tipo', 'all');
  const list = data.tournaments.filter((t) => type === 'all' || t.eventType === type);
  return (
    <>
      <PageTitle sub={`${data.tournaments.length} torneios publicados na ${edition}, do mais recente ao mais antigo.`}>Torneios</PageTitle>
      <div className="mt-4">
        <Chips options={TYPE_FILTERS} value={type} onChange={setType} label="Tipo de torneio" />
      </div>
      <div className="mt-4 grid gap-2 lg:grid-cols-2">
        {list.length ? (
          list.map((t) => <TournamentRow key={t.id} t={t} edition={edition} cards={cards} />)
        ) : (
          <EmptyState action={<button type="button" onClick={() => setType('all')} className="font-bold text-accent underline">Mostrar todos</button>}>
            Nenhum torneio desse tipo nesta edição.
          </EmptyState>
        )}
      </div>
    </>
  );
}

function BreakdownBars({ rows, total, cards, edition }) {
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.leader ?? 'outros'} className="flex items-center gap-2.5 text-sm">
          <LeaderThumb code={r.leader} cards={cards} size="h-11 w-11" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <ChartLeaderLabel code={r.leader} cards={cards} edition={edition} />
              <span className="shrink-0 tabular-nums text-ink-2">
                <b className="text-ink">{r.count}</b> ({pct(total ? r.count / total : 0)})
              </span>
            </div>
            <LeaderMeter value={r.count} max={total} colors={leaderColors(r.leader, cards)} className="mt-1 h-2.5" />
          </div>
        </div>
      ))}
    </div>
  );
}

function groupResults(results) {
  const m = new Map();
  for (const r of results) m.set(r.leader, (m.get(r.leader) ?? 0) + 1);
  return [...m.entries()].map(([leader, count]) => ({ leader, count })).sort((a, b) => b.count - a.count);
}

function ResultRow({ r, cards, edition, open, onToggle, tournament }) {
  return (
    <div className="border-b border-line last:border-0">
      <div className="flex items-center gap-2.5 px-3 py-2">
        <Placement n={r.placement} />
        <LeaderThumb code={r.leader} cards={cards} size="h-10 w-10" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{r.player}</div>
          {tournament ? (
            <Link to={`/${edition}/torneio/${tournament.id}`} className="block truncate text-xs text-ink-2 hover:underline">
              {dateBR(tournament.date)} · {tournament.name}
              <span className="block truncate text-ink-3">
                {[EVENT_PT[tournament.eventType], tournament.players && `${nf.format(tournament.players)} jog.`].filter(Boolean).join(' · ')}
              </span>
            </Link>
          ) : (
            <div className="text-xs text-ink-2">
              <LeaderLabel code={r.leader} cards={cards} edition={edition} small showCode={false} />
            </div>
          )}
        </div>
        {r.deck.length > 0 ? (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            className={`h-11 shrink-0 rounded-xl border border-line px-3 text-sm font-bold ${open ? 'bg-accent text-paper' : 'bg-sheet hover:bg-sheet-2'}`}
          >
            {open ? 'Fechar' : 'Ver lista'}
          </button>
        ) : (
          <span className="shrink-0 text-xs text-ink-3">sem lista</span>
        )}
      </div>
      {open && (
        <div className="px-3 pb-4 pt-1">
          <DeckGrid deck={r.deck} leader={r.leader} cards={cards} />
          <DeckStats deck={r.deck} leader={r.leader} cards={cards} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {r.deckUrl ? (
              <a href={r.deckUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent hover:underline">
                Abrir no Egman Deck Builder <Icon name="out" className="h-4 w-4" />
              </a>
            ) : (
              <span />
            )}
            <button type="button" onClick={onToggle} className="h-11 rounded-xl border border-line bg-sheet px-3 text-sm font-bold hover:bg-sheet-2">
              Fechar lista
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function BackLink({ to, children }) {
  return (
    <Link to={to} className="-ml-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
      <Icon name="back" className="h-4 w-4" />
      {children}
    </Link>
  );
}

export function Tournament({ edition, cards, data, id }) {
  const t = data.tournaments.find((x) => x.id === id);
  const [openRaw, setOpenRaw] = useQueryState('listas', '');
  const open = new Set(openRaw ? openRaw.split('|') : []);
  const setOpen = (fn) => setOpenRaw([...(typeof fn === 'function' ? fn(open) : fn)].join('|'));
  if (!t)
    return (
      <EmptyState action={<Link to={`/${edition}/torneios`} className="font-bold text-accent underline">Ver torneios</Link>}>Torneio não encontrado nesta edição.</EmptyState>
    );
  const registered = t.breakdown.reduce((s, b) => s + b.count, 0);
  const partial = t.players && registered < t.players * 0.9;
  const withDeck = t.results.filter((r) => r.deck.length).map((r) => `${r.placement}-${r.player}`);
  const toggle = (k) =>
    setOpen((s) => {
      const n = new Set(s);
      n.has(k) ? n.delete(k) : n.add(k);
      return n;
    });
  const allOpen = withDeck.length > 0 && withDeck.every((k) => open.has(k));

  return (
    <>
      <BackLink to={`/${edition}/torneios`}>Torneios</BackLink>
      <h1 className="mt-1 font-display text-[1.9rem] leading-[1.05]">{t.name}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2">
        <span>{dateBR(t.date)}</span>
        {t.players && <><span aria-hidden>·</span><span>{nf.format(t.players)} jogadores</span></>}
        {t.rounds && <><span aria-hidden>·</span><span>{t.rounds} rodadas</span></>}
        <EventTag type={t.eventType} />
        {t.source && (
          <a href={t.source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-accent hover:underline">
            Fonte <Icon name="out" className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <Section
        title={`Top ${t.results.length}`}
        className="mt-5"
        aside={
          withDeck.length > 0 && (
            <button type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(withDeck))} className="min-h-11 font-bold text-accent hover:underline">
              {allOpen ? 'Fechar todas' : 'Abrir todas as listas'}
            </button>
          )
        }
      >
        <Panel>
          {t.results.map((r) => {
            const k = `${r.placement}-${r.player}`;
            return <ResultRow key={k} r={r} cards={cards} edition={edition} open={open.has(k)} onToggle={() => toggle(k)} />;
          })}
        </Panel>
      </Section>

      <div className="grid gap-x-8 lg:grid-cols-2">
        <Section title="Líderes no top" aside={`${t.results.length} jogadores`}>
          <BreakdownBars rows={othersLast(groupResults(t.results))} total={t.results.length} cards={cards} edition={edition} />
        </Section>
        <Section title="Líderes jogados" aside={partial ? `${registered} de ${t.players} registrados` : `${registered} jogadores`}>
          {t.breakdown.length ? (
            <BreakdownBars rows={othersLast(t.breakdown).slice(0, 10)} total={registered} cards={cards} edition={edition} />
          ) : (
            <p className="text-sm text-ink-2">O torneio não publicou os líderes dos participantes.</p>
          )}
        </Section>
      </div>
    </>
  );
}

/* ───────────────────────────── Líderes ───────────────────────────── */

const COLS = [
  { key: 'topCut', label: 'Top cut', short: 'no top', title: 'Entradas no top cut publicado' },
  { key: 'top8', label: 'T8', short: 'top 8' },
  { key: 'wins', label: 'Títulos', short: 'títulos' },
  { key: 'conversion', label: 'Conversão', short: 'conversão', title: 'Top cut ÷ participações, só torneios com ≥ 90% dos líderes registrados' },
  { key: 'participations', label: 'Partic.', short: 'jogado', title: 'Vezes que o líder foi jogado' },
  { key: 'top32', label: 'T32', short: 'top 32' },
  { key: 'top16', label: 'T16', short: 'top 16' },
  { key: 'top4', label: 'T4', short: 'top 4' },
];

function SortLabel({ label, dir }) {
  return (
    <span className="inline-flex items-center gap-1">
      {label}
      <Icon name="down" className={`h-3.5 w-3.5 ${dir === 'asc' ? 'rotate-180' : ''}`} />
    </span>
  );
}

const fmt = (l, key) => (key === 'conversion' ? pct(l.conversion, 1) : key === 'participations' ? played(l) : l[key] == null ? '—' : nf.format(l[key]));

export function Leaders({ edition, cards, data }) {
  const [sort, setSortKey] = useQueryState('ordem', 'topCut');
  const [dir, setDir] = useQueryState('sentido', 'desc');
  const setSort = (k) => {
    if (k === sort) setDir(dir === 'desc' ? 'asc' : 'desc');
    else {
      setSortKey(k);
      setDir('desc');
    }
  };
  const sign = dir === 'asc' ? -1 : 1;
  const col = COLS.find((c) => c.key === sort);
  const weak = (l) => sort === 'conversion' && (l.conversion == null || l.participationsBase < SMALL_SAMPLE);
  const [q, setQ] = useQueryState('busca', '');
  const [favs] = useFavorites();
  const ranked = [...(data.stats.leaders ?? [])].sort((a, b) => weak(a) - weak(b) || sign * ((b[sort] ?? -1) - (a[sort] ?? -1)) || b.topCut - a.topCut);
  const max = sort === 'conversion' ? 1 : ranked.reduce((sum, l) => sum + (l[sort] ?? 0), 0);
  const norm = (x) => (x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const needle = norm(q.trim());
  const matches = (l) => !needle || norm(l.name ?? leaderName(l.leader, cards)).includes(needle) || norm(l.leader).includes(needle);
  const rankOf = new Map(ranked.map((l, i) => [l.leader, i + 1]));
  const rows = ranked.filter(matches).sort((a, b) => favs.includes(b.leader) - favs.includes(a.leader));
  return (
    <>
      <PageTitle sub={`${ranked.length} líderes com resultado na ${edition}. Favoritos aparecem primeiro.`}>Líderes</PageTitle>
      <label className="relative mt-4 flex max-w-md items-center">
        <span className="sr-only">Buscar líder</span>
        <Icon name="search" className="pointer-events-none absolute left-3 h-5 w-5 text-ink-2" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nome ou código (ex.: Luffy, OP09)"
          className="h-11 w-full rounded-xl border border-line bg-sheet pl-10 pr-11 text-base placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button type="button" onClick={() => setQ('')} aria-label="Limpar busca" className="absolute right-0 flex h-11 w-11 items-center justify-center text-ink-2 hover:text-ink">
            <Icon name="close" className="h-4 w-4" />
          </button>
        )}
      </label>
      <div className="mt-3 md:hidden">
        <Chips options={COLS.slice(0, 5).map((c) => ({ key: c.key, label: c.key === sort ? <SortLabel label={c.label} dir={dir} /> : c.label }))} value={sort} onChange={setSort} label="Ordenar por (toque de novo para inverter)" />
      </div>

      {!rows.length && (
        <div className="mt-3">
          <EmptyState action={<button type="button" onClick={() => setQ('')} className="font-bold text-accent underline">Limpar busca</button>}>
            Nenhum líder encontrado para “{q}”.
          </EmptyState>
        </div>
      )}
      {/* celular: lista */}
      <Panel className={`mt-3 divide-y divide-line md:hidden ${rows.length ? '' : 'hidden'}`}>
        {rows.map((l, i) => (
          <LeaderRow
            key={l.leader}
            l={l}
            rank={rankOf.get(l.leader)}
            fav={favs.includes(l.leader)}
            cards={cards}
            edition={edition}
            value={fmt(l, sort)}
            valueLabel={col.short}
            meter={l[sort] ?? 0}
            meterMax={max}
          />
        ))}
      </Panel>

      {/* telas largas: tabela ordenável */}
      <Panel className={`mt-5 hidden overflow-x-auto ${rows.length ? 'md:block' : ''}`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="px-3 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-ink-3">#</th>
              <th className="px-2 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-ink-3">Líder</th>
              {COLS.map((c) => (
                <th key={c.key} className="px-1 py-1.5 text-right" title={c.title} aria-sort={sort === c.key ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  <button
                    type="button"
                    onClick={() => setSort(c.key)}
                    className={`min-h-11 rounded-lg px-2 text-xs font-bold uppercase tracking-[0.06em] ${sort === c.key ? 'bg-accent text-paper' : 'text-ink-3 hover:bg-sheet-2 hover:text-ink'}`}
                  >
                    {sort === c.key ? <SortLabel label={c.label} dir={dir} /> : c.label}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((l, i) => (
              <tr key={l.leader} className="border-b border-line last:border-0 hover:bg-sheet-2">
                <td className="px-3 py-2 font-display text-lg tabular-nums text-ink-2">{rankOf.get(l.leader)}</td>
                <td className="px-2 py-2">
                  <div className="flex items-center gap-2.5">
                    <LeaderThumb code={l.leader} cards={cards} size="h-11 w-11" />
                    <ChartLeaderLabel code={l.leader} cards={cards} edition={edition} />
                    {favs.includes(l.leader) && <Icon name="star" filled className="h-4 w-4 shrink-0 text-accent" />}
                  </div>
                </td>
                {COLS.map((c) => (
                  <td key={c.key} className={`px-3 py-2 text-right tabular-nums ${sort === c.key ? 'font-bold text-ink' : 'text-ink-2'}`}>
                    {c.key === 'conversion' && l.conversion != null ? (
                      <span title={`${l.participationsBase} participações na base`}>
                        {pct(l.conversion, 1)}
                        <span className="ml-1 text-xs text-ink-3">/{l.participationsBase}</span>
                        {l.participationsBase < SMALL_SAMPLE && <span className="block text-xs font-normal text-ink-3">amostra pequena</span>}
                      </span>
                    ) : (
                      fmt(l, c.key)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <HowToRead cuts={cutCounts(data.tournaments)} small={SMALL_SAMPLE} />
    </>
  );
}

function ConsensusGroup({ title, hint, cards: list, cardsMap }) {
  if (!list.length) return null;
  return (
    <div className="mt-5 first:mt-0">
      <div className="mb-2.5 flex items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-[0.08em] text-ink-2">{title}</span>
        <span className="text-xs text-ink-2">{hint}</span>
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
        {list.map((c) => (
          <CardTile key={c.code} code={c.code} cards={cardsMap} qty={String(Math.round(c.avgCopies * 10) / 10).replace('.', ',')} caption={`${pct(c.inclusion)} das listas`} />
        ))}
      </div>
    </div>
  );
}

export function Leader({ edition, cards, data, code }) {
  const l = (data.stats.leaders ?? []).find((x) => x.leader === code);
  const consensus = data.stats.consensus?.[code];
  const results = useMemo(
    () =>
      data.tournaments
        .flatMap((t) => t.results.filter((r) => r.leader === code).map((r) => ({ ...r, tournament: t })))
        .sort((a, b) => a.placement - b.placement || (b.tournament.date ?? '').localeCompare(a.tournament.date ?? '')),
    [data.tournaments, code],
  );
  const [openRaw, setOpenRaw] = useQueryState('listas', '');
  const open = new Set(openRaw ? openRaw.split('|') : []);
  const toggle = (k) => {
    const n = new Set(open);
    n.has(k) ? n.delete(k) : n.add(k);
    setOpenRaw([...n].join('|'));
  };
  const [favs, toggleFav] = useFavorites();
  const isFav = favs.includes(code);
  if (!l)
    return <EmptyState action={<Link to={`/${edition}/lideres`} className="font-bold text-accent underline">Ver líderes</Link>}>Líder sem dados nesta edição.</EmptyState>;

  const core = consensus?.cards.filter((c) => c.inclusion >= 0.9) ?? [];
  const freq = consensus?.cards.filter((c) => c.inclusion >= 0.5 && c.inclusion < 0.9) ?? [];
  const flex = consensus?.cards.filter((c) => c.inclusion < 0.5) ?? [];
  const listKeys = results.filter((r) => r.deck.length).map((r) => `${r.tournament.id}-${r.placement}-${r.player}`);
  const withList = listKeys.length;
  const allOpen = withList > 0 && listKeys.every((k) => open.has(k));

  return (
    <>
      <BackLink to={`/${edition}/lideres`}>Líderes</BackLink>
      <div className="mt-1 flex gap-4">
        <div className="w-20 shrink-0 sm:w-28">
          <CardTile code={code} cards={cards} />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[2.1rem] leading-none">{l.name ?? leaderName(code, cards)}</h1>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-ink-2">
            <ColorDots code={code} cards={cards} />
            {code} · {edition}
          </div>
          <button
            type="button"
            aria-pressed={isFav}
            onClick={() => toggleFav(code)}
            className={`mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-bold ${isFav ? 'bg-accent text-paper' : 'bg-sheet hover:bg-sheet-2'}`}
          >
            <Icon name="star" filled={isFav} className={`h-4 w-4 ${isFav ? 'text-mark' : ''}`} />
            {isFav ? 'Nos favoritos' : 'Favoritar'}
          </button>
          {consensus?.decks > 0 && (
            <button
              type="button"
              onClick={() => document.getElementById('consenso')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="ml-2 mt-2 inline-flex min-h-11 items-center rounded-xl border border-line bg-sheet px-3 text-sm font-bold hover:bg-sheet-2"
            >
              Lista consenso
            </button>
          )}
          <div className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-5">
            <Figure value={l.topCut} label="no top" />
            <Figure value={l.top8 ?? '—'} label="top 8" />
            <Figure value={l.wins} label="títulos" />
            <Figure value={played(l)} label="participações" />
            <Figure
              value={pct(l.conversion, 1)}
              label={l.conversion == null ? 'conversão (sem base)' : l.participationsBase < SMALL_SAMPLE ? `conversão (amostra pequena: ${l.participationsBase})` : `conversão (${l.participationsBase})`}
            />
          </div>
        </div>
      </div>

      <Section
        title="Listas do top"
        aside={
          <>
            {results.length} resultados · {withList} com lista
            {withList > 0 && (
              <button
                type="button"
                onClick={() => setOpenRaw(allOpen ? '' : listKeys.join('|'))}
                className="ml-2 min-h-11 font-bold text-accent hover:underline"
              >
                {allOpen ? 'Fechar todas' : 'Abrir todas'}
              </button>
            )}
          </>
        }
      >
        {results.length ? (
          <Panel>
            {results.map((r) => {
              const k = `${r.tournament.id}-${r.placement}-${r.player}`;
              return <ResultRow key={k} r={r} cards={cards} edition={edition} tournament={r.tournament} open={open.has(k)} onToggle={() => toggle(k)} />;
            })}
          </Panel>
        ) : (
          <EmptyState>Nenhum resultado no top publicado para este líder.</EmptyState>
        )}
      </Section>

      <Section id="consenso" title="Lista consenso" aside={consensus?.decks ? `${consensus.decks} listas do top` : null}>
        {consensus?.decks ? (
          <>
            <p className="mb-4 max-w-prose text-sm text-pretty text-ink-2">
              O número no canto é a média de cópias; embaixo, em quantas listas do top a carta aparece. Comece pelo núcleo e ajuste com as opções.
            </p>
            <ConsensusGroup title="Núcleo" hint="90% ou mais das listas" cards={core} cardsMap={cards} />
            <ConsensusGroup title="Frequentes" hint="50% a 89%" cards={freq} cardsMap={cards} />
            <ConsensusGroup title="Opções" hint="menos da metade" cards={flex} cardsMap={cards} />
          </>
        ) : (
          <EmptyState>Nenhuma decklist publicada para este líder.</EmptyState>
        )}
      </Section>
    </>
  );
}

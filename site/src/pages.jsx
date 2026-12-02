// Páginas do site: Dashboard, Torneios, Torneio, Líderes, Líder e Decklists.
import { useMemo, useState } from 'react';
import { EVENT_PT, allDecks, cardImage, colorFill, dateBR, leaderName, metaShare, pct } from './data.js';
import {
  Bar, CardTile, DateBadge, DeckGrid, EmptyState, LeaderLabel, LeaderThumb, Link, Panel, Placement, Section, SectionLink, StatCard,
} from './ui.jsx';

const nf = new Intl.NumberFormat('pt-BR');
const winnerOf = (t) => t.results.find((r) => r.placement === 1) ?? t.results[0];

function EventTag({ type }) {
  if (!type || !EVENT_PT[type]) return null;
  const tone = type === 'Large Official Event' ? 'bg-blue-500/15 text-blue-300' : type === 'Small Official Event' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-500/15 text-zinc-300';
  return <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${tone}`}>{EVENT_PT[type]}</span>;
}

/* ───────────────────────────── Dashboard ───────────────────────────── */

function metaReport(stats, share, tournaments, cards) {
  const leaders = stats.leaders ?? [];
  if (!leaders.length || !share.rows.length) return [];
  const top3 = share.rows.filter((r) => r.leader).slice(0, 3);
  const maisTop = [...leaders].sort((a, b) => b.topCut - a.topCut)[0];
  const maisTitulos = [...leaders].sort((a, b) => b.wins - a.wins)[0];
  const conv = leaders.filter((l) => l.conversion != null && l.participationsBase >= 10).sort((a, b) => b.conversion - a.conversion)[0];
  const n = (c) => leaderName(c, cards);
  const out = [
    `Em ${tournaments.length} torneios da edição ${stats.format}, foram registradas ${nf.format(share.total)} participações. ${n(top3[0]?.leader)} é o líder mais jogado (${pct(top3[0]?.share, 1)}), seguido de ${top3
      .slice(1)
      .map((r) => `${n(r.leader)} (${pct(r.share, 1)})`)
      .join(' e ')}.`,
    `${n(maisTop.leader)} é quem mais chega ao top cut (${maisTop.topCut} vezes)${maisTitulos.wins ? `, e ${maisTitulos.leader === maisTop.leader ? 'também lidera em títulos' : `${n(maisTitulos.leader)} lidera em títulos`} (${maisTitulos.wins}).` : '.'}`,
  ];
  if (conv) {
    out.push(
      `Para treinar, vale olhar a conversão: entre os líderes com pelo menos 10 participações nos torneios com dados completos, ${n(conv.leader)} converte melhor — ${pct(conv.conversion, 1)} das vezes em que foi jogado chegou ao top.`,
    );
  }
  return out;
}

export function Dashboard({ edition, cards, data }) {
  const { tournaments, stats } = data;
  const share = useMemo(() => metaShare(tournaments, 15), [tournaments]);
  const featured = (stats.leaders ?? []).slice(0, 6);
  const players = tournaments.reduce((s, t) => s + (t.players ?? 0), 0);
  const leadersCount = new Set(tournaments.flatMap((t) => [...t.breakdown.map((b) => b.leader), ...t.results.map((r) => r.leader)]).filter(Boolean)).size;
  const latest = tournaments[0];
  const latestWinner = latest && winnerOf(latest);
  const report = metaReport(stats, share, tournaments, cards);
  const heroArt = featured[0]?.leader;

  return (
    <>
      <Panel className="relative overflow-hidden p-5 sm:p-8">
        {heroArt && (
          <img src={cardImage(heroArt, cards)} alt="" onError={(e) => e.currentTarget.remove()} className="absolute inset-0 h-full w-full object-cover object-[50%_20%] opacity-25 blur-[1px]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/85 to-zinc-950/40" />
        <div className="relative">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> One Piece TCG · meta
          </div>
          <h1 className="mt-2 flex flex-wrap items-center gap-3 text-3xl font-bold text-white sm:text-4xl">
            Meta OPTCG <span className="rounded-lg bg-blue-600 px-2.5 py-0.5 text-lg font-semibold">{edition}</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-zinc-300">Os líderes e decklists que estão chegando ao top, compilados dos torneios publicados.</p>
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Torneios" value={nf.format(tournaments.length)} icon="🏆" />
            <StatCard label="Jogadores" value={nf.format(players)} icon="👥" hint="soma das inscrições" />
            <StatCard label="Líderes" value={nf.format(leadersCount)} icon="⚓" />
            {latest && (
              <Link to={`/${edition}/torneio/${latest.id}`} className="group col-span-2 rounded-xl border border-white/10 bg-zinc-950/60 p-4 backdrop-blur hover:border-blue-500/50 lg:col-span-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Último torneio →</div>
                <div className="mt-1 truncate font-semibold text-white group-hover:text-blue-300">{latest.name}</div>
                <div className="text-xs text-zinc-500">
                  {dateBR(latest.date)} · {latest.players ?? '?'} jogadores
                </div>
                {latestWinner && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-zinc-300">
                    <LeaderThumb code={latestWinner.leader} cards={cards} size="h-6 w-6" />
                    <span className="text-amber-300">🏆</span>
                    <span className="truncate">{latestWinner.player}</span>
                  </div>
                )}
              </Link>
            )}
          </div>
        </div>
      </Panel>

      <Section title="Líderes em destaque" action={<SectionLink to={`/${edition}/lideres`}>Ranking completo</SectionLink>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((l) => (
            <Link key={l.leader} to={`/${edition}/lider/${l.leader}`} className="group overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/70 hover:border-blue-500/50">
              <div className="relative h-36 overflow-hidden" style={{ background: colorFill(l.leader, cards) }}>
                <img
                  src={cardImage(l.leader, cards)}
                  alt=""
                  loading="lazy"
                  onError={(e) => e.currentTarget.remove()}
                  className="h-full w-full object-cover object-[50%_18%] transition group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-zinc-900 to-transparent" />
              </div>
              <div className="p-4 pt-1">
                <div className="font-semibold text-white">{l.name ?? leaderName(l.leader, cards)}</div>
                <div className="text-xs text-zinc-500">{l.leader}</div>
                <div className="mt-3 flex items-center gap-3">
                  <Bar value={l.conversion ?? 0} max={0.3} fill={colorFill(l.leader, cards)} />
                  <span className="w-14 shrink-0 text-right text-sm font-semibold tabular-nums text-white" title="Conversão: vezes no top ÷ vezes jogado">
                    {pct(l.conversion, 1)}
                  </span>
                </div>
                <div className="mt-3 flex justify-between border-t border-white/5 pt-3 text-xs text-zinc-400">
                  <span>
                    <b className="text-zinc-200">{l.topCut}</b> no top cut · <b className="text-zinc-200">{nf.format(l.participations)}</b> partic.
                  </span>
                  {l.wins > 0 && <span className="font-semibold text-amber-300">{l.wins} {l.wins === 1 ? 'título' : 'títulos'}</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {report.length > 0 && (
        <Panel className="mt-8 p-5 sm:p-6">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">Resumo do meta</div>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-zinc-300">
            {report.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </Panel>
      )}

      <div className="grid gap-x-8 lg:grid-cols-[3fr_2fr]">
        <Section title="Distribuição do meta">
          <Panel className="divide-y divide-white/5">
            {share.rows.map((r, i) => (
              <div key={r.leader ?? 'outros'} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-5 shrink-0 text-right text-xs tabular-nums text-zinc-500">{r.leader ? i + 1 : ''}</span>
                <LeaderThumb code={r.leader} cards={cards} size="h-9 w-9" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <LeaderLabel code={r.leader} cards={cards} edition={edition} small />
                    <span className="shrink-0 tabular-nums text-zinc-400">
                      {nf.format(r.count)} · <b className="text-zinc-100">{pct(r.share, 1)}</b>
                    </span>
                  </div>
                  <Bar value={r.share} max={share.rows[0]?.share || 1} fill={r.leader ? colorFill(r.leader, cards) : '#52525b'} className="mt-1.5 h-1.5" />
                </div>
              </div>
            ))}
          </Panel>
        </Section>

        <Section title="Torneios recentes" action={<SectionLink to={`/${edition}/torneios`}>Todos</SectionLink>}>
          <div className="space-y-2">
            {tournaments.slice(0, 6).map((t) => (
              <TournamentRow key={t.id} t={t} edition={edition} cards={cards} compact />
            ))}
          </div>
        </Section>
      </div>
    </>
  );
}

/* ───────────────────────────── Torneios ───────────────────────────── */

function TournamentRow({ t, edition, cards, compact = false }) {
  const w = winnerOf(t);
  return (
    <Link to={`/${edition}/torneio/${t.id}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-zinc-900/70 p-3 hover:border-blue-500/50">
      <DateBadge iso={t.date} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold text-white">{t.name}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
          {!compact && <EventTag type={t.eventType} />}
          <span>{t.players ? `${nf.format(t.players)} jogadores` : 'jogadores n/d'}</span>
          {t.rounds && <span>· {t.rounds} rodadas</span>}
          <span>· Top {t.results.length}</span>
        </div>
      </div>
      {w && (
        <div className="hidden shrink-0 items-center gap-2 text-sm text-zinc-300 sm:flex">
          <LeaderThumb code={w.leader} cards={cards} size="h-8 w-8" />
          <div className="max-w-36 text-right">
            <div className="truncate">🏆 {w.player}</div>
            <div className="truncate text-xs text-zinc-500">{leaderName(w.leader, cards)}</div>
          </div>
        </div>
      )}
    </Link>
  );
}

const TYPE_FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'Large Official Event', label: 'Oficial grande' },
  { key: 'Small Official Event', label: 'Oficial pequeno' },
  { key: 'Unofficial Event', label: 'Não oficial' },
];

function Pills({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => onChange(o.key)}
          className={`rounded-full border px-3 py-1 text-sm ${value === o.key ? 'border-blue-500 bg-blue-500/15 text-white' : 'border-white/10 text-zinc-400 hover:text-white'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tournaments({ edition, cards, data }) {
  const [type, setType] = useState('all');
  const list = data.tournaments.filter((t) => type === 'all' || t.eventType === type);
  return (
    <>
      <h1 className="text-2xl font-bold text-white">Torneios · {edition}</h1>
      <p className="mt-1 text-sm text-zinc-400">{data.tournaments.length} torneios publicados, do mais recente ao mais antigo.</p>
      <div className="mt-5">
        <Pills options={TYPE_FILTERS} value={type} onChange={setType} />
      </div>
      <div className="mt-5 space-y-2">
        {list.length ? list.map((t) => <TournamentRow key={t.id} t={t} edition={edition} cards={cards} />) : <EmptyState>Nenhum torneio desse tipo.</EmptyState>}
      </div>
    </>
  );
}

function BreakdownBars({ rows, total, cards, edition }) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.leader ?? 'outros'} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm">
          <LeaderLabel code={r.leader} cards={cards} edition={edition} small />
          <span className="tabular-nums text-zinc-400">
            {r.count} <span className="text-zinc-500">({pct(total ? r.count / total : 0)})</span>
          </span>
          <div className="col-span-2">
            <Bar value={r.count} max={max} fill={r.leader ? colorFill(r.leader, cards) : '#52525b'} />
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
    <div className="border-b border-white/5 last:border-0">
      <div className="flex items-center gap-3 px-3 py-2.5">
        <Placement n={r.placement} />
        <LeaderThumb code={r.leader} cards={cards} size="h-9 w-9" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium text-white">{r.player}</div>
          {tournament ? (
            <Link to={`/${edition}/torneio/${tournament.id}`} className="block truncate text-xs text-zinc-400 hover:text-blue-300">
              {dateBR(tournament.date)} · {tournament.name}
            </Link>
          ) : (
            <div className="text-xs text-zinc-400">
              <LeaderLabel code={r.leader} cards={cards} edition={edition} small />
            </div>
          )}
        </div>
        {r.deck.length > 0 ? (
          <button type="button" onClick={onToggle} className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-blue-500/60">
            {open ? 'Fechar lista' : 'Ver lista'}
          </button>
        ) : (
          <span className="shrink-0 text-xs italic text-zinc-500">sem lista</span>
        )}
      </div>
      {open && (
        <div className="px-3 pb-4">
          <DeckGrid deck={r.deck} leader={r.leader} cards={cards} />
          {r.deckUrl && (
            <a href={r.deckUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-blue-400 hover:text-blue-300">
              Abrir no Egman Deck Builder ↗
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export function Tournament({ edition, cards, data, id }) {
  const t = data.tournaments.find((x) => x.id === id);
  const [open, setOpen] = useState(() => new Set());
  if (!t) return <EmptyState>Torneio não encontrado nesta edição.</EmptyState>;
  const registered = t.breakdown.reduce((s, b) => s + b.count, 0);
  const partial = t.players && registered < t.players * 0.9;
  const withDeck = t.results.filter((r) => r.deck.length).map((r) => `${r.placement}-${r.player}`);
  const toggle = (k) => setOpen((s) => {
    const n = new Set(s);
    n.has(k) ? n.delete(k) : n.add(k);
    return n;
  });
  const allOpen = withDeck.length > 0 && withDeck.every((k) => open.has(k));

  return (
    <>
      <Link to={`/${edition}/torneios`} className="text-sm text-zinc-400 hover:text-white">
        ← Torneios
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-zinc-400">
            <span>{dateBR(t.date)}</span>
            <span>· {edition}</span>
            {t.players && <span>· {nf.format(t.players)} jogadores</span>}
            {t.rounds && <span>· {t.rounds} rodadas</span>}
            <EventTag type={t.eventType} />
            {t.source && (
              <a href={t.source} target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300">
                Fonte ↗
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel className="p-5">
          <h2 className="flex items-baseline justify-between font-semibold text-white">
            Top cut <span className="text-xs font-normal text-zinc-500">{t.results.length} jogadores</span>
          </h2>
          <div className="mt-4">
            <BreakdownBars rows={groupResults(t.results)} total={t.results.length} cards={cards} edition={edition} />
          </div>
        </Panel>
        <Panel className="p-5">
          <h2 className="flex items-baseline justify-between font-semibold text-white">
            Líderes jogados
            <span className="text-xs font-normal text-zinc-500">{partial ? `${registered} de ${t.players} registrados` : `${registered} jogadores`}</span>
          </h2>
          <div className="mt-4">
            {t.breakdown.length ? (
              <BreakdownBars rows={t.breakdown.slice(0, 10)} total={registered} cards={cards} edition={edition} />
            ) : (
              <p className="text-sm text-zinc-500">O torneio não publicou os líderes dos participantes.</p>
            )}
          </div>
        </Panel>
      </div>

      <Section
        title={`Top ${t.results.length}`}
        action={
          withDeck.length > 0 && (
            <button type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(withDeck))} className="text-sm font-medium text-blue-400 hover:text-blue-300">
              {allOpen ? 'Fechar todas as listas' : 'Abrir todas as listas'}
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
    </>
  );
}

/* ───────────────────────────── Líderes ───────────────────────────── */

const COLS = [
  { key: 'participations', label: 'Partic.', title: 'Vezes que o líder foi jogado' },
  { key: 'topCut', label: 'Top cut', title: 'Entradas no top cut publicado' },
  { key: 'top32', label: 'T32' },
  { key: 'top16', label: 'T16' },
  { key: 'top8', label: 'T8' },
  { key: 'top4', label: 'T4' },
  { key: 'wins', label: 'Títulos' },
  { key: 'conversion', label: 'Conversão', title: 'Top cut ÷ participações, só torneios com ≥ 90% dos líderes registrados' },
];

export function Leaders({ edition, cards, data }) {
  const [sort, setSort] = useState('topCut');
  const rows = [...(data.stats.leaders ?? [])].sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1) || b.topCut - a.topCut);
  return (
    <>
      <h1 className="text-2xl font-bold text-white">Líderes · {edition}</h1>
      <p className="mt-1 max-w-3xl text-sm text-zinc-400">
        Clique no título de uma coluna para ordenar. <b className="text-zinc-300">Conversão</b> = vezes no top ÷ vezes jogado, contando só os torneios em que pelo menos 90% dos
        jogadores têm líder registrado. Os cortes (T32, T16…) contam só torneios que publicaram aquele número de colocações; “—” quando nenhum publicou.
      </p>
      <Panel className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-zinc-400">
              <th className="px-4 py-3 font-semibold">#</th>
              <th className="px-2 py-3 font-semibold">Líder</th>
              {COLS.map((c) => (
                <th key={c.key} className="px-2 py-3 text-right font-semibold" title={c.title}>
                  <button type="button" onClick={() => setSort(c.key)} className={`uppercase ${sort === c.key ? 'text-blue-400' : 'hover:text-white'}`}>
                    {c.label}
                    {sort === c.key ? ' ↓' : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((l, i) => (
              <tr key={l.leader} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                <td className="px-4 py-2 tabular-nums text-zinc-500">{i + 1}</td>
                <td className="px-2 py-2">
                  <div className="flex items-center gap-3">
                    <LeaderThumb code={l.leader} cards={cards} size="h-9 w-9" />
                    <LeaderLabel code={l.leader} cards={cards} edition={edition} />
                  </div>
                </td>
                {COLS.map((c) => (
                  <td key={c.key} className={`px-2 py-2 text-right tabular-nums ${sort === c.key ? 'font-semibold text-white' : 'text-zinc-300'}`}>
                    {c.key === 'conversion' ? (
                      <span title={`${l.participationsBase} participações na base`}>
                        {pct(l.conversion, 1)}
                        {l.conversion != null && <span className="ml-1 text-xs text-zinc-500">/{l.participationsBase}</span>}
                      </span>
                    ) : l[c.key] == null ? (
                      <span className="text-zinc-600">—</span>
                    ) : (
                      nf.format(l[c.key])
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </>
  );
}

function ConsensusGroup({ title, hint, cards: list, cardsMap }) {
  if (!list.length) return null;
  return (
    <div className="mt-6">
      <h3 className="text-sm font-semibold text-white">
        {title} <span className="font-normal text-zinc-500">· {hint}</span>
      </h3>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
        {list.map((c) => (
          <CardTile key={c.code} code={c.code} cards={cardsMap} qty={Math.round(c.avgCopies * 10) / 10} caption={`${pct(c.inclusion)} das listas`} />
        ))}
      </div>
    </div>
  );
}

export function Leader({ edition, cards, data, code }) {
  const l = (data.stats.leaders ?? []).find((x) => x.leader === code);
  const consensus = data.stats.consensus?.[code];
  const decks = useMemo(() => allDecks(data.tournaments).filter((d) => d.leader === code), [data.tournaments, code]);
  const results = useMemo(
    () => data.tournaments.flatMap((t) => t.results.filter((r) => r.leader === code).map((r) => ({ ...r, tournament: t }))),
    [data.tournaments, code],
  );
  const [open, setOpen] = useState(null);
  if (!l) return <EmptyState>Líder sem dados nesta edição.</EmptyState>;

  const core = consensus?.cards.filter((c) => c.inclusion >= 0.9) ?? [];
  const freq = consensus?.cards.filter((c) => c.inclusion >= 0.5 && c.inclusion < 0.9) ?? [];
  const flex = consensus?.cards.filter((c) => c.inclusion < 0.5) ?? [];

  return (
    <>
      <Link to={`/${edition}/lideres`} className="text-sm text-zinc-400 hover:text-white">
        ← Líderes
      </Link>
      <div className="mt-4 grid gap-6 md:grid-cols-[220px_1fr]">
        <div className="mx-auto w-44 md:w-full">
          <CardTile code={code} cards={cards} />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-white">{l.name ?? leaderName(code, cards)}</h1>
          <div className="mt-1 text-sm text-zinc-400">
            {code} · {edition}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <StatCard label="Participações" value={nf.format(l.participations)} />
            <StatCard label="Top cut" value={l.topCut} />
            <StatCard label="Top 8" value={l.top8 ?? '—'} />
            <StatCard label="Títulos" value={l.wins} />
            <StatCard label="Conversão" value={pct(l.conversion, 1)} hint={l.conversion != null ? `base: ${l.participationsBase} partic.` : 'sem base completa'} />
          </div>
        </div>
      </div>

      <Section title="Lista consenso" action={consensus && <span className="text-sm text-zinc-400">{consensus.decks} listas do top</span>}>
        {consensus?.decks ? (
          <Panel className="p-5">
            <p className="text-sm text-zinc-400">
              Cada carta mostra a média de cópias (no canto) e em quantas listas do top ela aparece. Use o núcleo como ponto de partida e as opções para ajustar ao meta.
            </p>
            <ConsensusGroup title="Núcleo" hint="em 90% ou mais das listas" cards={core} cardsMap={cards} />
            <ConsensusGroup title="Frequentes" hint="entre 50% e 89%" cards={freq} cardsMap={cards} />
            <ConsensusGroup title="Opções" hint="em menos da metade" cards={flex} cardsMap={cards} />
          </Panel>
        ) : (
          <EmptyState>Nenhuma decklist publicada para este líder.</EmptyState>
        )}
      </Section>

      <Section title={`Resultados no top (${results.length})`} action={<SectionLink to={`/${edition}/decklists?lider=${code}`}>Só as decklists</SectionLink>}>
        <Panel>
          {results.map((r) => {
            const k = `${r.tournament.id}-${r.placement}-${r.player}`;
            return <ResultRow key={k} r={r} cards={cards} edition={edition} tournament={r.tournament} open={open === k} onToggle={() => setOpen(open === k ? null : k)} />;
          })}
        </Panel>
        {decks.length === 0 && <p className="mt-2 text-sm text-zinc-500">Nenhuma lista publicada.</p>}
      </Section>
    </>
  );
}

/* ───────────────────────────── Decklists ───────────────────────────── */

const PAGE = 20;

export function Decklists({ edition, cards, data, query }) {
  const decks = useMemo(() => allDecks(data.tournaments), [data.tournaments]);
  const leaders = useMemo(() => {
    const m = new Map();
    for (const d of decks) m.set(d.leader, (m.get(d.leader) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [decks]);
  const filter = query.get('lider') ?? '';
  const [topN, setTopN] = useState('all');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState(null);

  const list = decks.filter((d) => (!filter || d.leader === filter) && (topN === 'all' || d.placement <= Number(topN)));
  const onLeader = (e) => {
    setLimit(PAGE);
    window.location.hash = `/${edition}/decklists${e.target.value ? `?lider=${e.target.value}` : ''}`;
  };

  return (
    <>
      <h1 className="text-2xl font-bold text-white">Decklists · {edition}</h1>
      <p className="mt-1 text-sm text-zinc-400">{decks.length} listas publicadas nos tops da edição.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <select value={filter} onChange={onLeader} className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Todos os líderes</option>
          {leaders.map(([code, n]) => (
            <option key={code ?? 'x'} value={code ?? ''}>
              {leaderName(code, cards)} {code ? `(${code})` : ''} · {n}
            </option>
          ))}
        </select>
        <Pills
          options={[
            { key: 'all', label: 'Todo o top' },
            { key: '8', label: 'Top 8' },
            { key: '4', label: 'Top 4' },
            { key: '1', label: 'Campeões' },
          ]}
          value={topN}
          onChange={(k) => {
            setTopN(k);
            setLimit(PAGE);
          }}
        />
      </div>
      <Panel className="mt-5">
        {list.length ? (
          list.slice(0, limit).map((d) => {
            const k = `${d.tournament.id}-${d.placement}-${d.player}`;
            return <ResultRow key={k} r={d} cards={cards} edition={edition} tournament={d.tournament} open={open === k} onToggle={() => setOpen(open === k ? null : k)} />;
          })
        ) : (
          <div className="p-8 text-center text-zinc-400">Nenhuma lista com esses filtros.</div>
        )}
      </Panel>
      {list.length > limit && (
        <div className="mt-4 text-center">
          <button type="button" onClick={() => setLimit(limit + PAGE)} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-200 hover:border-blue-500/60">
            Mostrar mais ({list.length - limit} restantes)
          </button>
        </div>
      )}
    </>
  );
}

import { useRef, useState } from 'react';
import { cardImage, leaderName, normalizeSearch } from './data.js';
import { Block, ColorDots, EmptyState, Icon, LeaderThumb, Section, ds } from './ui.jsx';

const number = new Intl.NumberFormat('pt-BR');
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const percent = (numerator, denominator) => denominator > 0 ? `${decimal.format(numerator / denominator * 100)}%` : '—';
const tableClass = 'w-full text-left text-data tabular-nums';
const headClass = 'whitespace-nowrap border-b border-line bg-sheet-2 px-3 py-2 text-label font-medium text-ink-2';
const cellClass = 'border-b border-line px-3 py-2';
const colorsPt = { Red: 'vermelho', Green: 'verde', Blue: 'azul', Purple: 'roxo', Black: 'preto', Yellow: 'amarelo' };

export function rateTone(value, matrix = false) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'neutral';
  const margin = matrix ? 3 : 2;
  return value > 50 + margin ? 'positive' : value < 50 - margin ? 'negative' : 'neutral';
}

const rateText = (value) => ({ positive: 'text-emerald-300', negative: 'text-rose-300', neutral: 'text-ink' })[rateTone(value)];
const ratio = (numerator, denominator) => denominator > 0 ? numerator / denominator * 100 : null;

export function filterMatchups(matchups, filter) {
  return matchups.filter((item) => filter === 'all' || (item.g > 0 && rateTone(ratio(item.w, item.g)) === filter));
}

function leaderInfo(snapshot, cards) {
  const names = Object.fromEntries(snapshot.tier.filter((row) => row.images.length)
    .map((row) => [row.images[0].src.match(/((?:OP|ST|EB|P)-?\d+-\d+)\.webp/i)?.[1], row.images[0].alt]));
  const leaderCards = { ...cards };
  for (const leader of snapshot.slice.leaders) {
    for (const code of [leader.l, ...leader.m.map((item) => item.o)]) {
      const source = snapshot.cards[code];
      leaderCards[code] = {
        ...cards[code],
        name: names[code] ?? cards[code]?.name ?? source?.n ?? code,
        colors: cards[code]?.colors ?? source?.c ?? [],
      };
    }
  }
  const nameOf = (code) => leaderCards[code]?.name ?? snapshot.cards[code]?.n ?? leaderName(code, cards);
  return { leaderCards, nameOf };
}

function LeaderIdentity({ code, snapshot, leaderCards, nameOf, compact = false, detail = code }) {
  const colors = leaderCards[code]?.colors ?? [];
  const sourceImage = snapshot.cards[code]?.image;
  return (
    <span className="inline-flex items-center gap-2 text-left">
      {sourceImage ? (
        <img src={sourceImage} alt="" loading="lazy" className={`${compact ? 'h-10 w-10' : 'h-12 w-12'} shrink-0 rounded-lg border border-line bg-sheet-2 object-cover object-[50%_22%]`} />
      ) : <LeaderThumb code={code} cards={leaderCards} size={compact ? 'h-10 w-10' : 'h-12 w-12'} />}
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 font-semibold">
          <ColorDots code={code} cards={leaderCards} />
          {colors.length > 0 && <span className="sr-only">Cores: {colors.map((color) => colorsPt[color] ?? color).join(', ')}. </span>}
          <span>{nameOf(code)}</span>
        </span>
        <span className="block text-meta font-normal text-ink-3">{detail}</span>
      </span>
    </span>
  );
}

function Table({ label, headings, children, className = '' }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto rounded-box border border-line bg-sheet">
      <table className={`${tableClass} ${className}`}>
        <caption className="sr-only">{label}</caption>
        <thead><tr>{headings.map((heading) => <th key={heading} scope="col" className={headClass}>{heading}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}


const tierCode = (row) => row.images[0]?.src.match(/((?:OP|ST|EB|P)-?\d+-\d+)\.webp/i)?.[1];

export function filterTierRows(tier, query, nameOf) {
  const needle = normalizeSearch(query.trim());
  const result = [];
  let group = null;
  for (const row of tier.slice(1)) {
    if (row.cells.length === 1) {
      group = row;
      continue;
    }
    const code = tierCode(row);
    if (needle && !normalizeSearch(nameOf(code)).includes(needle) && !normalizeSearch(code).includes(needle)) continue;
    if (group) result.push(group);
    group = null;
    result.push(row);
  }
  return result;
}

function TierPanel({ snapshot, cards }) {
  const [query, setQuery] = useState('');
  const { leaderCards, nameOf } = leaderInfo(snapshot, cards);
  const rows = filterTierRows(snapshot.tier, query, nameOf);
  const groupName = (value) => value.startsWith('Favored') ? 'Favoráveis ao meta'
    : value.startsWith('Even') ? 'Equilibrados' : value.startsWith('Unfavored') ? 'Desfavoráveis ao meta' : value;
  return (
    <section aria-label="Tier list" className="mt-4">
      <search className="mb-4 max-w-md">
        <label className="block text-label font-medium text-ink-2">
          Buscar líder
          <span className="relative mt-1 flex items-center">
            <Icon name="search" className="pointer-events-none absolute left-3 h-5 w-5 text-ink-2" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder="Nome ou código" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              className="h-11 w-full rounded-box border border-line bg-sheet pl-10 pr-3 text-input placeholder:text-ink-3" />
          </span>
        </label>
      </search>
      {rows.length ? <Table label="Tier list OPlay" headings={['Pos.', 'Líder', 'Partidas', 'V-D', 'Jogadores', 'Vitórias', '1º', '2º', 'Ajustada', 'Uso']} className="min-w-[760px]">
        {rows.map((row, index) => {
          if (row.cells.length === 1) return <tr key={index}><th scope="rowgroup" colSpan={10} className="bg-sheet-2 px-3 py-2 text-left text-label font-semibold">{groupName(row.cells[0])}</th></tr>;
          const code = tierCode(row);
          return (
            <tr key={code ?? index}>
              <td className={`${cellClass} text-data`}>{row.cells[0]}</td>
              <th scope="row" className={`${cellClass} text-data font-normal`}>
                <LeaderIdentity code={code} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} compact />
              </th>
              {row.cells.slice(2).map((value, i) => {
                const parts = i >= 3 && i <= 5 ? value.match(/^(\d+(?:[.,]\d+)?%)(.*)$/) : null;
                return <td key={i} className={`${cellClass} whitespace-nowrap text-data`}>
                  {parts ? <><span className={rateText(parseFloat(parts[1].replace(',', '.')))}>{parts[1]}</span>{parts[2] && <span className={`${i === 3 ? 'ml-1 text-meta' : 'block text-meta leading-tight'} font-normal text-ink`}>{parts[2]}</span>}</>
                    : <span className={i >= 3 && i <= 6 ? rateText(parseFloat(value)) : ''}>{value}</span>}
                </td>;
              })}
            </tr>
          );
        })}
      </Table> : <p role="status" className="text-data text-ink-2">Nenhum líder encontrado para “{query}”.</p>}
      {rows.length > 0 && <p className="mt-2 text-meta text-ink-3">Deslize para ver todas as colunas. As taxas e margens são as exibidas na fonte.</p>}
    </section>
  );
}

function LeaderMatchups({ leader, snapshot, leaderCards, nameOf }) {
  const [filter, setFilter] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const groups = [
    ['positive', 'Favoráveis', 'bg-emerald-400'], ['neutral', 'Equilibrados', 'bg-ink-3'], ['negative', 'Desfavoráveis', 'bg-rose-400'],
  ];
  const filtered = filterMatchups(leader.m, filter);
  const visible = showAll ? filtered : filtered.slice(0, 20);
  return (
    <Block title="Confrontos" aside="Resultados contra cada oponente">
      <div role="group" aria-label="Filtrar confrontos" className="mb-3 flex flex-wrap gap-2">
        {groups.map(([value, label, bar]) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => { setFilter(filter === value ? 'all' : value); setShowAll(false); }}
            className={ds.chip(filter === value)}>
            <span aria-hidden="true" className={`h-2.5 w-1 rounded-full ${bar}`} /><span className="text-ink-2">{label}</span><span className="tabular-nums text-ink">{filterMatchups(leader.m, value).length}</span>
          </button>
        ))}
      </div>
      {visible.length ? <div id="oplay-leader-matchups">
        <Table label={`Confrontos de ${nameOf(leader.l)}`} headings={['Oponente', 'Vitórias', '1º', '2º', 'Turnos', 'Partidas']} className="min-w-[650px]">
          {visible.map((item) => {
            const first = ratio(item.wf, item.gf);
            const second = ratio(item.w - item.wf, item.g - item.gf);
            return <tr key={item.o}>
              <th scope="row" className={`${cellClass} text-data font-normal`}><LeaderIdentity code={item.o} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} compact /></th>
              <td className={`${cellClass} text-data font-semibold ${rateText(ratio(item.w, item.g))}`}>{percent(item.w, item.g)}</td>
              <td className={`${cellClass} text-data ${rateText(first)}`}>{percent(item.wf, item.gf)}</td>
              <td className={`${cellClass} text-data ${rateText(second)}`}>{percent(item.w - item.wf, item.g - item.gf)}</td>
              <td className={`${cellClass} text-meta font-medium text-ink-2`}>{Number.isFinite(item.tn) ? number.format(item.tn) : '—'}</td>
              <td className={`${cellClass} text-meta font-medium text-ink-2`}>{number.format(item.o === leader.l ? item.g / 2 : item.g)}</td>
            </tr>;
          })}
        </Table>
        <p className="mt-2 text-meta text-ink-3">Deslize para ver todas as colunas.</p>
      </div> : <p role="status" className="text-data text-ink-2">Nenhum confronto nesta categoria.</p>}
      {filtered.length > 20 && <button type="button" aria-expanded={showAll} aria-controls="oplay-leader-matchups"
        onClick={() => setShowAll(!showAll)} className={`mt-3 ${ds.buttonOutline}`}>
        {showAll ? 'Mostrar menos' : `Exibir todos (${filtered.length})`}
      </button>}
    </Block>
  );
}

const signed = (value) => `${value < 0 ? '−' : '+'}${Math.abs(value)}`;

function CardArt({ code, name, cards, className = '' }) {
  const [error, setError] = useState(false);
  const base = `block aspect-[600/838] w-full rounded-md ${className}`;
  if (error) return <span className={`${base} flex items-center justify-center border border-line bg-sheet-2 p-1 text-center text-micro leading-tight text-ink-2 [overflow-wrap:anywhere]`}>{name}</span>;
  return <img src={cardImage(code, cards)} alt={name} loading="lazy" decoding="async" draggable={false}
    onError={() => setError(true)} className={`${base} select-none bg-sheet-2 object-cover`} />;
}

function DeckCards({ deck, leader, cards, nameOf }) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {deck.c.map((item) => {
        const name = nameOf(item.c);
        const copies = [1, 2, 3, 4].map((n) => item.q.find(([count]) => count === n)?.[1] ?? 0);
        const max = Math.max(...copies);
        const usage = percent(item.g, leader.g);
        return (
          <li key={item.c} title={`${name} (${item.c}) · em ${usage} dos decks`} className="overflow-hidden rounded-box border border-line bg-sheet transition-colors hover:border-accent">
            <div className="relative">
              <CardArt code={item.c} name={name} cards={cards} />
              <div className="absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-1 rounded-b-md bg-black/65 px-1.5 py-1 backdrop-blur-[2px]">
                <span className="text-ui font-medium leading-none tabular-nums text-white">{usage}</span>
                <span className="text-meta font-medium leading-none text-white/80">dos decks</span>
              </div>
            </div>
            <div className="px-1.5 pb-1.5 pt-1">
              <p className="truncate text-meta leading-tight text-ink">{name}</p>
              <p className="text-meta font-medium leading-tight text-ink-3">{item.c}</p>
              <div role="img" aria-label={`Cópias por deck: ${item.q.map(([count, decks]) => `${count}× em ${number.format(decks)}`).join(', ')}`}>
                <div className="mt-1.5 flex h-8 items-end gap-[2px]">
                  {copies.map((count, i) => <span key={i} className={`flex-1 rounded-t-[2px] ${count === max && max > 0 ? 'bg-accent' : count ? 'bg-accent/32' : 'bg-line'}`}
                    style={{ height: count ? `${Math.max(count / max * 100, 6)}%` : '2px' }} />)}
                </div>
                <div aria-hidden="true" className="mt-0.5 flex gap-[2px] text-meta font-medium leading-none text-ink-3">
                  {[1, 2, 3, 4].map((n) => <span key={n} className="flex-1 text-center tabular-nums">{n}</span>)}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function OpeningHand({ hand, cards, nameOf }) {
  const rows = hand.c.map(([code, initial, , final]) => ({ code, final, delta: hand.n ? Math.round((final - initial) / hand.n * 100) : 0 }));
  const groups = [
    ['Mantidas ou buscadas', 'Aparecem mais na mão depois do mulligan e das buscas.', rows.filter((row) => row.delta >= 0).sort((a, b) => b.delta - a.delta), 'border-emerald-400/55 bg-emerald-400/7', 'text-emerald-300'],
    ['Devolvidas no mulligan', 'Saem da mão com mais frequência ao trocar as cartas.', rows.filter((row) => row.delta < 0).sort((a, b) => a.delta - b.delta), 'border-rose-400/55 bg-rose-400/7', 'text-rose-300'],
  ].filter(([, , items]) => items.length);
  return (
    <>
      <p className="mb-3 text-meta leading-relaxed text-ink-2">{number.format(hand.n)} mãos registradas · {percent(hand.k, hand.n)} mantidas. Percentual: presença na mão após o mulligan; variação em pontos.</p>
      <div className="grid gap-3 lg:grid-cols-2">
        {groups.map(([title, description, items, box, tone]) => (
          <div key={title} className={`rounded-box border-[1.5px] p-3 ${box}`}>
            <h4 className={`text-ui font-semibold ${tone}`}>{title}</h4>
            <p className="text-meta text-ink-3">{description}</p>
            <ul className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {items.map((item) => (
                <li key={item.code} title={`${nameOf(item.code)} (${item.code})`} className="min-w-0 text-center">
                  <CardArt code={item.code} name={nameOf(item.code)} cards={cards} />
                  <p className="mt-1 text-ui font-medium leading-none tabular-nums text-ink">{percent(item.final, hand.n)}</p>
                  <p className={`mt-0.5 text-label font-semibold leading-none tabular-nums ${tone}`}>{signed(item.delta)}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

function PopularDecks({ decks, cards, nameOf }) {
  return (
    <ul className="space-y-2">
      {decks.map((item, index) => {
        const counts = new Map();
        for (const code of item.k) counts.set(code, (counts.get(code) ?? 0) + 1);
        return (
          <li key={index} className="rounded-box border border-line bg-sheet p-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta">
              <h4 className="font-medium text-ink">Deck {index + 1}</h4>
              <span className={`font-semibold ${rateText(ratio(item.w, item.g))}`}>{percent(item.w, item.g)} de vitórias</span>
              <span className="text-ink-3">{number.format(item.g)} partidas · {number.format(item.u)} jogadores</span>
              <span className="ml-auto whitespace-nowrap text-ink-3">{item.k.length} cartas</span>
            </div>
            <ul className="mt-2 flex flex-wrap gap-1">
              {[...counts].map(([code, count]) => (
                <li key={code} title={`${count}× ${nameOf(code)} (${code})`} className="relative w-12">
                  <CardArt code={code} name={nameOf(code)} cards={cards} />
                  <span className="absolute -bottom-0.5 -right-0.5 rounded-[4px] bg-sheet-2 px-1 text-meta font-medium tabular-nums text-ink ring-1 ring-line">{count}</span>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}

function CurveGrid({ curve, cards, nameOf }) {
  const turns = [...new Set(curve.map((turn) => turn.t))].sort((a, b) => a - b);
  const columns = { gridTemplateColumns: `var(--rotulo) repeat(${turns.length}, minmax(0, 1fr))` };
  return (
    <div className="overflow-hidden rounded-box border border-line bg-sheet [--rotulo:2.5rem] sm:[--rotulo:5rem]">
      <div className="grid bg-sheet-2" style={columns} aria-hidden="true">
        <span />
        {turns.map((t) => <span key={t} className="border-l border-line py-1.5 text-center text-label font-medium text-ink-2">T{t}</span>)}
      </div>
      {[[1, '1º', 'Em primeiro'], [0, '2º', 'Em segundo']].map(([first, short, long]) => (
        <div key={first} role="group" aria-label={`Curva jogando ${long.toLowerCase()}`} className="grid border-t border-line" style={columns}>
          <span className="flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-2 text-center">
            <span className="font-display text-rank leading-none text-ink sm:text-title">{short}</span>
            <span className="hidden text-meta font-medium leading-tight text-ink-3 sm:block">{long}</span>
          </span>
          {turns.map((t) => {
            const turn = curve.find((item) => item.t === t && item.f === first);
            return (
              <ul key={t} aria-label={`Turno ${t}`} className="flex min-w-0 flex-wrap content-start justify-center gap-1.5 border-l border-line px-1 py-2">
                {turn?.o.map(([code, count]) => {
                  const name = code ? nameOf(code) : 'Sem jogada';
                  return (
                    <li key={code || 'none'} title={`T${t}: ${name} · ${percent(count, turn.n)}`} className="relative w-full max-w-[2.75rem] overflow-hidden rounded-md sm:w-[calc(50%-0.1875rem)] sm:max-w-[4.25rem]">
                      {code ? <CardArt code={code} name={name} cards={cards} />
                        : <span className="flex aspect-[600/838] w-full items-start justify-center rounded-md border border-dashed border-line px-0.5 pt-1 text-center text-micro font-medium leading-tight text-ink-3 sm:pt-2 sm:text-tiny">Sem jogada</span>}
                      <span className="absolute inset-x-0 bottom-0 bg-black/65 py-0.5 text-center text-meta font-medium leading-tight tabular-nums text-white backdrop-blur-[2px]">{percent(count, turn.n)}</span>
                    </li>
                  );
                }) ?? <li className="text-meta text-ink-3">—</li>}
              </ul>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function OplayLeaderPanel({ snapshot, cards, leader, selected, setSelected }) {
  const { leaderCards, nameOf } = leaderInfo(snapshot, cards);
  const key = `fmt|top20|${leader.l}`;
  const deck = snapshot.decks[key];
  const analysis = snapshot.ap[key];
  const leaderDetail = (item) => `${item.l} · ${number.format(item.g)} ${item.g === 1 ? 'partida' : 'partidas'} · ${number.format(item.u)} ${item.u === 1 ? 'jogador' : 'jogadores'}`;
  const chooseLeader = (event, code) => {
    const details = event.currentTarget.closest('details');
    setSelected(code);
    if (details) {
      details.open = false;
      details.querySelector('summary')?.focus();
    }
  };

  return (
    <section aria-label="Por líder" className="mt-4">
      <p className="mb-1 text-label font-medium text-ink-2">Escolha um líder</p>
      <details className={`relative max-w-md ${ds.control}`}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2" aria-label={`Escolher líder: ${nameOf(leader.l)} · ${leaderDetail(leader)}`}>
          <LeaderIdentity code={leader.l} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} detail={leaderDetail(leader)} compact />
          <Icon name="down" className="h-4 w-4 shrink-0 text-ink-3" />
        </summary>
        <div role="group" aria-label="Líderes disponíveis" className="max-h-80 overflow-y-auto border-t border-line p-1">
          {snapshot.slice.leaders.map((item) => (
            <button key={item.l} type="button" aria-pressed={selected === item.l} onClick={(event) => chooseLeader(event, item.l)}
              className={`flex w-full min-h-11 items-center rounded-lg px-2 py-1 text-left hover:bg-sheet-2 ${selected === item.l ? 'bg-sheet-2' : ''}`}>
              <LeaderIdentity code={item.l} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} detail={leaderDetail(item)} compact />
            </button>
          ))}
        </div>
      </details>
      <div aria-label={`Resumo de ${nameOf(leader.l)}`} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          ['Vitórias', percent(leader.w, leader.g), ratio(leader.w, leader.g), `${number.format(leader.g)} partidas`],
          ['Em primeiro', percent(leader.wf, leader.gf), ratio(leader.wf, leader.gf), `${number.format(leader.gf)} partidas`],
          ['Em segundo', percent(leader.w - leader.wf, leader.g - leader.gf), ratio(leader.w - leader.wf, leader.g - leader.gf), `${number.format(leader.g - leader.gf)} partidas`],
          ['Uso', percent(leader.g, snapshot.slice.n * 2), null, `${number.format(leader.u)} jogadores`],
          ['Listas', number.format(leader.dl), null, 'registradas'],
          ...(Number.isFinite(leader.tn) ? [['Duração', `${number.format(leader.tn)} turnos`, null, 'em média']] : []),
        ].map(([label, value, rate, detail]) => (
          <div key={label} className={`${ds.card} px-3 py-2`}>
            <p className="text-meta text-ink-3">{label}</p>
            <p className={`mt-1 font-display text-figure tabular-nums ${rate == null ? 'text-ink' : rateText(rate)}`}>{value}</p>
            <p className="text-meta text-ink-2">{detail}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-meta text-ink-3">Verde: acima de 52% · vermelho: abaixo de 48% · demais: neutro.</p>

      <LeaderMatchups key={leader.l} leader={leader} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} />
      <Block title={`Cartas nos decks (${deck.c.length})`}>
        <DeckCards deck={deck} leader={leader} cards={cards} nameOf={nameOf} />
      </Block>
      <Block title="Mão inicial">
        <OpeningHand hand={analysis.mi} cards={cards} nameOf={nameOf} />
      </Block>
      <Block title={`Decks populares (${deck.d.length})`}>
        <PopularDecks decks={deck.d} cards={cards} nameOf={nameOf} />
      </Block>
      <Block title="Curva mais comum">
        <p className="mb-3 text-meta leading-relaxed text-ink-2">Cartas mais jogadas em cada turno, indo primeiro e segundo. Percentual sobre os jogos registrados naquele turno.</p>
        <CurveGrid curve={analysis.cv} cards={cards} nameOf={nameOf} />
      </Block>
    </section>
  );
}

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
const toNumber = (value) => Number(String(value).replace(/[^\d]/g, ''));

export function parseMatrixCell(value) {
  const lines = value.split('\n');
  const mirror = lines[0] === 'Mirror';
  const rate = mirror ? 50 : /^\d+(?:[.,]\d+)?%$/.test(lines[0]) ? Number(lines[0].slice(0, -1).replace(',', '.')) : null;
  const first = lines[lines.indexOf('1st') + 1];
  const second = lines[lines.indexOf('2nd') + 1];
  const games = lines.length > 5 ? toNumber(lines.at(-1)) : null;
  return { mirror, rate, label: mirror ? '50%' : lines[0], first: lines.includes('1st') ? first : null, second: lines.includes('2nd') ? second : null, games };
}

function MatrixCell({ cell, small = false }) {
  return (
    <>
      <span className={`flex items-center justify-center font-semibold leading-none tabular-nums ${small ? 'h-[26px] text-title' : 'h-7 text-figure'} ${cell.games != null && cell.games < 20 ? 'text-ink-3' : 'text-ink'}`}>{cell.label}</span>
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

function MatrixLegend() {
  const [open, setOpen] = useState(false);
  const step = (index) => <span className="inline-flex h-[13px] w-[13px] shrink-0 items-center justify-center rounded-full border border-accent/60 text-micro font-bold leading-none text-accent">{index}</span>;
  return (
    <aside aria-label="Legenda da matriz" className="mb-3 overflow-hidden rounded-box border border-line bg-sheet px-3 py-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-2 py-0.5 text-label font-medium text-ink-2 sm:hidden">
        Como ler a matriz<Icon name="down" className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`${open ? 'flex' : 'hidden'} mt-2 flex-wrap items-start gap-x-5 gap-y-3 sm:mt-0 sm:flex`}>
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="block w-24 shrink-0 overflow-hidden rounded-md py-[9px]" style={{ backgroundColor: tint(64) }}>
            <MatrixCell cell={{ label: '64%', first: '71%', second: '58%', games: 42 }} small />
          </span>
          <span>
            <span className="mb-1.5 block text-meta font-semibold leading-none text-ink-2">Como ler uma célula</span>
            <ul className="space-y-[5px] text-meta leading-[14px] text-ink-2">
              <li className="flex items-center gap-1.5">{step(1)}Taxa de vitória da linha contra a coluna</li>
              <li className="flex items-center gap-1.5">{step(2)}Indo primeiro e indo segundo</li>
              <li className="flex items-center gap-1.5">{step(3)}Partidas por trás desses números</li>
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
            <li className="flex items-center gap-2"><span className="block h-[15px] w-[26px] shrink-0 rounded-[3px]" style={{ backgroundColor: tint(50) }} />Equilibrado (47% a 53%): é um resultado, não uma célula vazia</li>
            <li className="flex items-center gap-2"><span className="block h-[15px] w-[26px] shrink-0 rounded-[3px] bg-sheet-2" />Menos de 20 partidas: sem cor e número apagado</li>
            <li className="flex items-center gap-2"><span className="block h-[15px] w-[26px] shrink-0 rounded-[3px] border border-line" style={{ backgroundImage: mirrorPattern }} />Mesmo líder: 50%, com a divisão de primeiro e segundo</li>
          </ul>
        </div>
      </div>
    </aside>
  );
}

function MatrixLeader({ code, cards, nameOf, scope }) {
  return (
    <th scope={scope} title={`${nameOf(code)} ${code}`} className={`rounded-md bg-sheet px-1 py-1.5 text-center font-medium ${scope === 'row' ? 'sticky left-0 z-10' : ''}`}>
      <span className="flex flex-col items-center gap-1">
        <LeaderThumb code={code} cards={cards} size="h-12 w-12" />
        <span aria-hidden="true" className="whitespace-nowrap text-tiny leading-none text-ink-3">{code}</span>
        <span className="sr-only">{nameOf(code)} {code}</span>
      </span>
    </th>
  );
}

export function OplayMatchupsPanel({ snapshot, cards }) {
  const { matrix } = snapshot;
  const { leaderCards, nameOf } = leaderInfo(snapshot, cards);
  const [sort, setSort] = useState('played');
  const rows = matrix.slice(1);
  const rates = new Map(snapshot.slice.leaders.map((item) => [item.l, ratio(item.w, item.g)]));
  const leaderCodes = rows.map((row) => row[0]);
  const sortedCodes = sort === 'rate'
    ? [...leaderCodes].sort((a, b) => (rates.get(b) ?? -1) - (rates.get(a) ?? -1))
    : leaderCodes;
  const totalIndex = matrix[0].findIndex((code) => /^vs top/i.test(code));
  const columns = [...sortedCodes.filter((code) => matrix[0].includes(code)), ...matrix[0].slice(1).filter((code, index) => index + 1 !== totalIndex && !leaderCodes.includes(code))];
  const sortedRows = sortedCodes.map((code) => rows.find((row) => row[0] === code));
  const versusTop = (code) => {
    const [sourceRate, sourceGames] = (totalIndex > 0 ? rows.find((row) => row[0] === code)?.[totalIndex] ?? '' : '').split('\n');
    if (/%$/.test(sourceRate ?? '') && sourceGames) return { g: toNumber(sourceGames), rate: Number(sourceRate.slice(0, -1)) };
    const leader = snapshot.slice.leaders.find((item) => item.l === code);
    const games = leader?.m.filter((item) => item.o !== code && columns.includes(item.o)) ?? [];
    const g = games.reduce((sum, item) => sum + item.g, 0);
    return { g, rate: ratio(games.reduce((sum, item) => sum + item.w, 0), g) };
  };
  return (
    <Section title="Confrontos" aside={`Os ${leaderCodes.length} líderes mais jogados`}>
      <MatrixLegend />
      <div role="group" aria-label="Ordenar matriz" className={`mb-3 ${ds.segmented}`}>
        {[['played', 'Mais jogados'], ['rate', 'Melhor taxa de vitória']].map(([value, label]) => (
          <button key={value} type="button" aria-pressed={sort === value} onClick={() => setSort(value)}
            className={ds.segment(sort === value)}>{label}</button>
        ))}
      </div>
      <div role="region" aria-label="Matriz de confrontos OPlay" tabIndex={0} className="relative overflow-x-auto rounded-box border border-line bg-sheet p-1">
        <table className="w-full border-separate border-spacing-[2px] text-meta">
          <caption className="sr-only">Taxa de vitória dos líderes das linhas contra os líderes das colunas</caption>
          <thead><tr>
            <th scope="col" className="sticky left-0 z-20 bg-sheet p-0 align-bottom">
              <span className="relative m-0.5 block h-[92px] min-w-[86px] overflow-hidden rounded-lg border border-line">
                <span aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(to top right, color-mix(in srgb, var(--color-accent) 16%, var(--color-sheet)) 49.5%, var(--color-line) 49.5% 50.5%, var(--color-sheet-2) 50.5%)' }} />
                <span className="absolute right-1.5 top-2 whitespace-nowrap text-meta font-bold text-ink-2">Oponente →</span>
                <span className="absolute bottom-2 left-1.5 whitespace-nowrap text-meta font-bold text-accent">↓ Líder</span>
              </span>
            </th>
            {columns.map((code) => <MatrixLeader key={code} code={code} cards={leaderCards} nameOf={nameOf} scope="col" />)}
            <th scope="col" className="whitespace-nowrap px-2 align-bottom text-tiny font-semibold text-ink-2">Contra o top {leaderCodes.length}</th>
          </tr></thead>
          <tbody>{sortedRows.map((row) => {
            const total = versusTop(row[0]);
            const tone = rateTone(total.rate);
            const color = tone === 'positive' ? WIN : tone === 'negative' ? LOSS : 'var(--color-ink-2)';
            return <tr key={row[0]}>
              <MatrixLeader code={row[0]} cards={leaderCards} nameOf={nameOf} scope="row" />
              {columns.map((column) => {
                const cell = parseMatrixCell(row[matrix[0].indexOf(column)] ?? '');
                const few = cell.games != null && cell.games < 20;
                const background = cell.mirror ? { backgroundImage: mirrorPattern } : { backgroundColor: cell.rate == null || few ? 'var(--color-sheet-2)' : tint(cell.rate) };
                const label = `${nameOf(row[0])} contra ${nameOf(column)}: ${cell.label}${cell.first != null ? `, 1º ${cell.first}, 2º ${cell.second}` : ''}${cell.games != null ? `, ${number.format(cell.games)} partidas` : ''}`;
                return <td key={column} aria-label={label} title={label} style={background} className="min-w-[90px] overflow-hidden rounded-md px-0 py-[9px] align-middle">
                  <MatrixCell cell={cell} />
                </td>;
              })}
              <td aria-label={`${nameOf(row[0])} contra o top ${leaderCodes.length}: ${total.rate == null ? '—' : percent(total.rate, 100)}, ${number.format(total.g)} partidas`} className="min-w-20 border-l-2 border-line px-2.5 text-center align-middle">
                <span className="block text-title font-semibold leading-none tabular-nums" style={{ color }}>{total.rate == null ? '—' : `${Math.round(total.rate)}%`}</span>
                <span aria-hidden="true" className="relative mx-auto mt-2 block h-1.5 w-full rounded-full bg-ink/12">
                  <span className="absolute left-1/2 top-[-2px] h-2.5 w-px bg-ink-3" />
                  {total.rate != null && <span className="absolute top-0 h-full rounded-full" style={{ backgroundColor: color, left: total.rate >= 50 ? '50%' : `${50 - Math.min((50 - total.rate) * 2, 50)}%`, width: `${Math.min(Math.abs(total.rate - 50) * 2, 50)}%` }} />}
                </span>
                <span className="mt-1.5 block text-meta leading-none tabular-nums text-ink-3">{number.format(total.g)}</span>
              </td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <p className="mt-2 text-meta text-ink-3">Deslize para ver a matriz.</p>
    </Section>
  );
}

const tabs = [
  { id: 'tier', label: 'Tier list' },
  { id: 'lider', label: 'Por líder' },
  { id: 'confrontos', label: 'Confrontos' },
];

export function Oplay({ snapshot, cards, edition }) {
  const [selected, setSelected] = useState(() => snapshot?.slice.leaders[0]?.l ?? '');
  const [tab, setTab] = useState('tier');
  const tabRefs = useRef([]);
  if (!snapshot) return <EmptyState>Nenhum retrato OPlay disponível ainda.</EmptyState>;

  const leader = snapshot.slice.leaders.find((item) => item.l === selected) ?? snapshot.slice.leaders[0];
  const updated = new Date(snapshot.generatedAt).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
  });
  const onTabKeyDown = (event, index) => {
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    setTab(tabs[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div>
      <h1 className="font-display text-display sm:text-hero">OPlayTCG</h1>
      <p className="mt-1.5 max-w-2xl text-lead text-ink-2">
        Simulador · {snapshot.format} · Ranked, Top 20% · {number.format(snapshot.slice.n)} partidas.
        Dados independentes dos torneios e do Ranked deste site.
      </p>
      <p className="mt-2 text-meta text-ink-3">
        Atualizado na fonte em {updated} (Brasília).{' '}
        <a href={snapshot.url} className="font-semibold text-accent underline">Ver fonte</a>
      </p>
      {edition && edition !== snapshot.format && <p className="mt-2 text-data text-ink-2">{`A edição selecionada é ${edition}; o retrato é de ${snapshot.format}.`}</p>}
      <div role="tablist" aria-label="Seções OPlay" className={`mt-5 pt-2 ${ds.tabList}`}>
        {tabs.map((item, index) => (
          <button key={item.id} id={`oplay-tab-${item.id}`} type="button" role="tab" aria-selected={tab === item.id}
            aria-controls={`oplay-panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1}
            ref={(element) => { tabRefs.current[index] = element; }} onClick={() => setTab(item.id)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
            className={ds.tab(tab === item.id)}>{item.label}</button>
        ))}
      </div>
      {tabs.map((item) => (
        <div key={item.id} id={`oplay-panel-${item.id}`} role="tabpanel" aria-labelledby={`oplay-tab-${item.id}`}
          hidden={tab !== item.id} tabIndex={tab === item.id ? 0 : undefined}>
          {tab === item.id && (item.id === 'tier' ? <TierPanel snapshot={snapshot} cards={cards} />
            : item.id === 'lider' ? <OplayLeaderPanel snapshot={snapshot} cards={cards} leader={leader} selected={selected} setSelected={setSelected} />
              : <OplayMatchupsPanel snapshot={snapshot} cards={cards} />)}
        </div>
      ))}
    </div>
  );
}

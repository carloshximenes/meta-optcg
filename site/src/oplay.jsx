import { useRef, useState } from 'react';
import { leaderName, normalizeSearch } from './data.js';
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
const rateBackground = (value, matrix = true) => ({ positive: 'bg-green-900/35', negative: 'bg-red-900/35', neutral: 'bg-sheet-2' })[rateTone(value, matrix)];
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

export function OplayLeaderPanel({ snapshot, cards, leader, selected, setSelected }) {
  const { leaderCards, nameOf } = leaderInfo(snapshot, cards);
  const key = `fmt|top20|${leader.l}`;
  const deck = snapshot.decks[key];
  const analysis = snapshot.ap[key];
  const cardsInDeck = (codes) => {
    const counts = new Map();
    for (const code of codes) counts.set(code, (counts.get(code) ?? 0) + 1);
    return [...counts].map(([code, count]) => `${count}× ${nameOf(code)} (${code})`).join(', ');
  };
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
        <Table label={`Cartas de ${nameOf(leader.l)}`} headings={['Carta', 'Frequência', 'Cópias registradas']} className="min-w-[500px]">
          {deck.c.map((item) => <tr key={item.c}>
            <th scope="row" className={`${cellClass} font-normal`}>{nameOf(item.c)} <span className="text-meta text-ink-3">{item.c}</span></th>
            <td className={cellClass}>{percent(item.g, leader.g)}</td>
            <td className={cellClass}>{item.q.map(([copies, count]) => `${copies}×: ${number.format(count)}`).join(' · ')}</td>
          </tr>)}
        </Table>
      </Block>
      <Block title="Mão inicial">
        <p className="mb-3 text-meta leading-relaxed text-ink-2">{number.format(analysis.mi.n)} mãos registradas · {percent(analysis.mi.k, analysis.mi.n)} mantidas.</p>
        <Table label={`Mão inicial de ${nameOf(leader.l)}`} headings={['Carta', 'Após mulligan', 'Variação']} className="min-w-[420px]">
          {analysis.mi.c.map(([code, initial, , final]) => <tr key={code}>
            <th scope="row" className={`${cellClass} font-normal`}>{nameOf(code)} <span className="text-meta text-ink-3">{code}</span></th>
            <td className={cellClass}>{percent(final, analysis.mi.n)}</td>
            <td className={cellClass}>{analysis.mi.n ? `${decimal.format((final - initial) / analysis.mi.n * 100)} p.p.` : '—'}</td>
          </tr>)}
        </Table>
      </Block>
      <Block title={`Decks populares (${deck.d.length})`}>
        <div className="grid gap-2">{deck.d.map((item, index) => <div key={index} className={`${ds.card} px-3 py-2.5`}>
          <h4 className="text-ui font-semibold">Deck {index + 1} · <span className={rateText(ratio(item.w, item.g))}>{percent(item.w, item.g)}</span> de vitórias</h4>
          <p className="mt-1 text-meta text-ink-3">{number.format(item.g)} partidas · {number.format(item.u)} jogadores</p>
          <p className="mt-2 text-data text-ink-2">{cardsInDeck(item.k)}</p>
        </div>)}</div>
      </Block>
      <Block title="Curva mais comum">
        <p className="mb-3 text-meta leading-relaxed text-ink-2">Jogadas registradas por turno; as contagens e amostras vêm da fonte.</p>
        <Table label={`Curva de ${nameOf(leader.l)}`} headings={['Turno', 'Posição', 'Amostra', 'Jogadas']} className="min-w-[600px]">
          {analysis.cv.map((turn) => <tr key={`${turn.t}-${turn.f}`}>
            <th scope="row" className={cellClass}>{turn.t}</th>
            <td className={cellClass}>{turn.f ? 'Primeiro' : 'Segundo'}</td>
            <td className={cellClass}>{number.format(turn.n)}</td>
            <td className={cellClass}>{turn.o.map(([code, count]) => `${code ? nameOf(code) : 'Sem jogada'}: ${percent(count, turn.n)}`).join(' · ')}</td>
          </tr>)}
        </Table>
      </Block>
    </section>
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
  const columns = [...sortedCodes.filter((code) => matrix[0].includes(code)), ...matrix[0].slice(1).filter((code) => !leaderCodes.includes(code))];
  const sortedRows = sortedCodes.map((code) => rows.find((row) => row[0] === code));
  return (
    <Section title="Confrontos" aside="Os 12 líderes mais jogados">
      <p className="mb-3 text-meta leading-relaxed text-ink-2">Taxa de vitória do líder da linha contra o líder da coluna. A ordenação considera apenas os 12 líderes desta matriz. Verde acima de 53%, vermelho abaixo de 47%; demais valores neutros.</p>
      <div role="group" aria-label="Ordenar matriz" className={`mb-3 ${ds.segmented}`}>
        {[['played', 'Mais jogados'], ['rate', 'Melhor taxa de vitória']].map(([value, label]) => (
          <button key={value} type="button" aria-pressed={sort === value} onClick={() => setSort(value)}
            className={ds.segment(sort === value)}>{label}</button>
        ))}
      </div>
      <div role="region" aria-label="Matriz de confrontos OPlay" tabIndex={0} className="relative overflow-x-auto rounded-box border border-line bg-sheet">
        <table className={`${tableClass} min-w-[1250px] border-collapse`}>
          <caption className="sr-only">Matriz de confrontos OPlay</caption>
          <thead><tr>{[matrix[0][0], ...columns].map((value, index) => (
            <th key={value} scope="col" className={`${headClass} ${index === 0 ? 'sticky left-0 z-10' : ''}`}>
              {index === 0 ? 'Líder / contra' : leaderCards[value]
                ? <LeaderIdentity code={value} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} compact />
                : value}
            </th>
          ))}</tr></thead>
          <tbody>{sortedRows.map((row) => <tr key={row[0]}>
            <th scope="row" className={`${cellClass} sticky left-0 z-10 bg-sheet font-normal`}>
              <LeaderIdentity code={row[0]} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} compact />
            </th>
            {columns.map((column) => {
              const value = row[matrix[0].indexOf(column)];
              const lines = value.split('\n');
              const rate = /^\d+(?:[.,]\d+)?%$/.test(lines[0]) ? Number(lines[0].slice(0, -1).replace(',', '.')) : null;
              return <td key={column} className={`${cellClass} min-w-24 text-center ${rateBackground(rate)}`}>
                <span className="font-semibold">{lines[0] === 'Mirror' ? 'Espelho' : lines[0]}</span>
                {lines.length > 1 && <span className="block whitespace-nowrap text-meta text-ink-3">{lines.slice(1).map((line) => line === '1st' ? '1º' : line === '2nd' ? '2º' : line).join(' ')}</span>}
              </td>;
            })}
          </tr>)}</tbody>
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

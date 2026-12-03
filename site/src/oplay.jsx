import { useRef, useState } from 'react';
import { cardImage, leaderName } from './data.js';
import { ColorDots, EmptyState, LeaderThumb, Section } from './ui.jsx';

const number = new Intl.NumberFormat('pt-BR');
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const percent = (numerator, denominator) => denominator > 0 ? `${decimal.format(numerator / denominator * 100)}%` : '—';
const tableClass = 'w-full text-left text-sm tabular-nums';
const headClass = 'whitespace-nowrap border-b border-line bg-sheet-2 px-3 py-2 text-xs text-ink-2';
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

function LeaderIdentity({ code, snapshot, leaderCards, nameOf, compact = false }) {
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
        <span className="block text-xs font-normal text-ink-3">{code}</span>
      </span>
    </span>
  );
}

function LeaderCard({ code, snapshot, cards, nameOf, className = '' }) {
  return <img src={snapshot.cards[code]?.image ?? cardImage(code, cards)} alt={nameOf(code)} loading="lazy"
    className={`aspect-[5/7] w-full rounded-lg bg-sheet-2 object-cover ${className}`} />;
}

function Table({ label, headings, children, className = '' }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto rounded-xl border border-line bg-sheet">
      <table className={`${tableClass} ${className}`}>
        <caption className="sr-only">{label}</caption>
        <thead><tr>{headings.map((heading) => <th key={heading} scope="col" className={headClass}>{heading}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Fold({ title, children }) {
  return (
    <details className="mt-3 rounded-xl border border-line bg-sheet">
      <summary className="cursor-pointer px-4 py-3 font-semibold">{title}</summary>
      <div className="border-t border-line p-3">{children}</div>
    </details>
  );
}

function TierPanel({ snapshot, cards }) {
  const { leaderCards, nameOf } = leaderInfo(snapshot, cards);
  const groupName = (value) => value.startsWith('Favored') ? 'Favoráveis ao meta'
    : value.startsWith('Even') ? 'Equilibrados' : value.startsWith('Unfavored') ? 'Desfavoráveis ao meta' : value;
  return (
    <Section title="Tier list" aside="Classificação e valores apresentados pelo OPlay">
      <p className="mb-3 text-sm text-ink-2">Vitórias acima de 52% em verde, abaixo de 48% em vermelho; demais valores neutros.</p>
      <Table label="Tier list OPlay" headings={['Pos.', 'Líder', 'Partidas', 'V-D', 'Jogadores', 'Vitórias', '1º', '2º', 'Ajustada', 'Uso']} className="min-w-[900px]">
        {snapshot.tier.slice(1).map((row, index) => {
          if (row.cells.length === 1) return <tr key={index}><th scope="rowgroup" colSpan={10} className="bg-sheet-2 px-3 py-2 text-left text-sm">{groupName(row.cells[0])}</th></tr>;
          const code = row.images[0]?.src.match(/((?:OP|ST|EB|P)-?\d+-\d+)\.webp/i)?.[1];
          return (
            <tr key={code ?? index}>
              <td className={cellClass}>{row.cells[0]}</td>
              <th scope="row" className={`${cellClass} font-normal`}>
                <LeaderIdentity code={code} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} compact />
              </th>
              {row.cells.slice(2).map((value, i) => <td key={i} className={`${cellClass} whitespace-nowrap ${i >= 3 && i <= 6 ? rateText(parseFloat(value)) : ''}`}>{value.replace(/%(\d)/, '% · $1')}</td>)}
            </tr>
          );
        })}
      </Table>
      <p className="mt-2 text-xs text-ink-3">Deslize para ver todas as colunas. As taxas e margens são as exibidas na fonte.</p>
    </Section>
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
  const chooseLeader = (event, code) => {
    const details = event.currentTarget.closest('details');
    setSelected(code);
    if (details) {
      details.open = false;
      details.querySelector('summary')?.focus();
    }
  };

  return (
    <Section title="Por líder" aside="Selecione um dos líderes analisados">
      <details className="relative max-w-md rounded-xl border border-line bg-sheet">
        <summary className="cursor-pointer px-3 py-2" aria-label={`Escolher líder: ${nameOf(leader.l)}`}>
          <LeaderIdentity code={leader.l} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} compact />
        </summary>
        <div role="group" aria-label="Líderes disponíveis" className="max-h-80 overflow-y-auto border-t border-line p-1">
          {snapshot.slice.leaders.map((item) => (
            <button key={item.l} type="button" aria-pressed={selected === item.l} onClick={(event) => chooseLeader(event, item.l)}
              className={`flex w-full min-h-11 items-center rounded-lg px-2 py-1 text-left hover:bg-sheet-2 ${selected === item.l ? 'bg-sheet-2' : ''}`}>
              <LeaderIdentity code={item.l} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} compact />
            </button>
          ))}
        </div>
      </details>
      <div className="mt-5 grid gap-5 sm:grid-cols-[150px_minmax(0,1fr)]">
        <LeaderCard code={leader.l} snapshot={snapshot} cards={leaderCards} nameOf={nameOf} className="max-w-36" />
        <div className="min-w-0">
          <LeaderIdentity code={leader.l} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} />
          <div aria-label={`Resumo de ${nameOf(leader.l)}`} className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              ['Vitórias', percent(leader.w, leader.g), ratio(leader.w, leader.g), `${number.format(leader.g)} partidas`],
              ['Em primeiro', percent(leader.wf, leader.gf), ratio(leader.wf, leader.gf), `${number.format(leader.gf)} partidas`],
              ['Em segundo', percent(leader.w - leader.wf, leader.g - leader.gf), ratio(leader.w - leader.wf, leader.g - leader.gf), `${number.format(leader.g - leader.gf)} partidas`],
              ['Uso', percent(leader.g, snapshot.slice.n * 2), null, `${number.format(leader.u)} jogadores`],
              ['Listas', number.format(leader.dl), null, 'registradas'],
              ...(Number.isFinite(leader.tn) ? [['Duração', `${number.format(leader.tn)} turnos`, null, 'em média']] : []),
            ].map(([label, value, rate, detail]) => (
              <div key={label} className="rounded-xl border border-line bg-sheet px-3 py-2.5">
                <p className="text-xs text-ink-3">{label}</p>
                <p className={`mt-1 text-lg font-semibold tabular-nums ${rate == null ? 'text-ink' : rateText(rate)}`}>{value}</p>
                <p className="text-xs text-ink-2">{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-ink-3">Verde: acima de 52% · vermelho: abaixo de 48% · demais: neutro.</p>

      <section className="mt-8">
        <h3 className="border-b border-line pb-2 font-display text-xl">Confrontos</h3>
        <p className="mt-2 text-sm text-ink-2">Resultados do líder contra cada oponente.</p>
        <div aria-label={`Confrontos em destaque de ${nameOf(leader.l)}`} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {leader.m.map((item) => {
            const mirror = item.o === leader.l;
            const first = ratio(item.wf, item.gf);
            const second = ratio(item.w - item.wf, item.g - item.gf);
            return <article key={item.o} className="min-w-0 rounded-xl border border-line bg-sheet p-2">
              <LeaderCard code={item.o} snapshot={snapshot} cards={leaderCards} nameOf={nameOf} />
              <div className="mt-2 grid grid-cols-2 gap-1 text-xs tabular-nums">
                <span className={`rounded px-1.5 py-1 ${rateBackground(first, false)}`}>1º <strong className={`block text-sm ${rateText(first)}`}>{percent(item.wf, item.gf)}</strong></span>
                <span className={`rounded px-1.5 py-1 ${rateBackground(second, false)}`}>2º <strong className={`block text-sm ${rateText(second)}`}>{percent(item.w - item.wf, item.g - item.gf)}</strong></span>
              </div>
              <div className="mt-2 flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                <ColorDots code={item.o} cards={leaderCards} />
                {leaderCards[item.o]?.colors?.length > 0 && <span className="sr-only">Cores: {leaderCards[item.o].colors.map((color) => colorsPt[color] ?? color).join(', ')}. </span>}
                <span className="min-w-0 break-words">{nameOf(item.o)}</span>
              </div>
              <strong className={`mt-1 block text-sm ${mirror ? 'text-ink-2' : rateText(ratio(item.w, item.g))}`}>{mirror ? 'Espelho' : percent(item.w, item.g)}</strong>
              <p className="text-xs text-ink-3">{item.o}</p>
              <p className="mt-2 text-xs text-ink-3">{number.format(mirror ? item.g / 2 : item.g)} partidas{Number.isFinite(item.tn) ? ` · ${number.format(item.tn)} turnos` : ''}</p>
            </article>;
          })}
        </div>
      </section>
      <Fold title={`Confrontos do líder (${leader.m.length})`}>
        <Table label={`Confrontos de ${nameOf(leader.l)}`} headings={['Oponente', 'Vitórias', 'Partidas', 'Em primeiro', 'Em segundo']} className="min-w-[540px]">
          {leader.m.map((item) => <tr key={item.o}>
            <th scope="row" className={`${cellClass} font-normal`}><LeaderIdentity code={item.o} snapshot={snapshot} leaderCards={leaderCards} nameOf={nameOf} compact /></th>
            <td className={`${cellClass} ${item.o === leader.l ? '' : rateText(ratio(item.w, item.g))}`}>{item.o === leader.l ? 'Espelho' : percent(item.w, item.g)}</td>
            <td className={cellClass}>{number.format(item.o === leader.l ? item.g / 2 : item.g)}</td>
            <td className={`${cellClass} ${rateText(ratio(item.wf, item.gf))}`}>{percent(item.wf, item.gf)}</td>
            <td className={`${cellClass} ${rateText(ratio(item.w - item.wf, item.g - item.gf))}`}>{percent(item.w - item.wf, item.g - item.gf)}</td>
          </tr>)}
        </Table>
      </Fold>
      <Fold title={`Cartas nos decks (${deck.c.length})`}>
        <Table label={`Cartas de ${nameOf(leader.l)}`} headings={['Carta', 'Frequência', 'Cópias registradas']} className="min-w-[500px]">
          {deck.c.map((item) => <tr key={item.c}>
            <th scope="row" className={`${cellClass} font-normal`}>{nameOf(item.c)} <span className="text-xs text-ink-3">{item.c}</span></th>
            <td className={cellClass}>{percent(item.g, leader.g)}</td>
            <td className={cellClass}>{item.q.map(([copies, count]) => `${copies}×: ${number.format(count)}`).join(' · ')}</td>
          </tr>)}
        </Table>
      </Fold>
      <Fold title="Mão inicial">
        <p className="mb-3 text-sm text-ink-2">{number.format(analysis.mi.n)} mãos registradas · {percent(analysis.mi.k, analysis.mi.n)} mantidas.</p>
        <Table label={`Mão inicial de ${nameOf(leader.l)}`} headings={['Carta', 'Após mulligan', 'Variação']} className="min-w-[420px]">
          {analysis.mi.c.map(([code, initial, , final]) => <tr key={code}>
            <th scope="row" className={`${cellClass} font-normal`}>{nameOf(code)} <span className="text-xs text-ink-3">{code}</span></th>
            <td className={cellClass}>{percent(final, analysis.mi.n)}</td>
            <td className={cellClass}>{analysis.mi.n ? `${decimal.format((final - initial) / analysis.mi.n * 100)} p.p.` : '—'}</td>
          </tr>)}
        </Table>
      </Fold>
      <Fold title={`Decks populares (${deck.d.length})`}>
        {deck.d.map((item, index) => <div key={index} className="border-b border-line py-3 last:border-0">
          <h4 className="font-semibold">Deck {index + 1} · <span className={rateText(ratio(item.w, item.g))}>{percent(item.w, item.g)}</span> de vitórias</h4>
          <p className="mt-1 text-xs text-ink-3">{number.format(item.g)} partidas · {number.format(item.u)} jogadores</p>
          <p className="mt-2 text-sm text-ink-2">{cardsInDeck(item.k)}</p>
        </div>)}
      </Fold>
      <Fold title="Curva mais comum">
        <p className="mb-3 text-sm text-ink-2">Jogadas registradas por turno; as contagens e amostras vêm da fonte.</p>
        <Table label={`Curva de ${nameOf(leader.l)}`} headings={['Turno', 'Posição', 'Amostra', 'Jogadas']} className="min-w-[600px]">
          {analysis.cv.map((turn) => <tr key={`${turn.t}-${turn.f}`}>
            <th scope="row" className={cellClass}>{turn.t}</th>
            <td className={cellClass}>{turn.f ? 'Primeiro' : 'Segundo'}</td>
            <td className={cellClass}>{number.format(turn.n)}</td>
            <td className={cellClass}>{turn.o.map(([code, count]) => `${code ? nameOf(code) : 'Sem jogada'}: ${percent(count, turn.n)}`).join(' · ')}</td>
          </tr>)}
        </Table>
      </Fold>
    </Section>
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
      <p className="mb-3 text-sm text-ink-2">Taxa de vitória do líder da linha contra o líder da coluna. A ordenação considera apenas os 12 líderes desta matriz. Verde acima de 53%, vermelho abaixo de 47%; demais valores neutros.</p>
      <div role="group" aria-label="Ordenar matriz" className="mb-3 flex flex-wrap gap-2">
        {[['played', 'Mais jogados'], ['rate', 'Melhor taxa de vitória']].map(([value, label]) => (
          <button key={value} type="button" aria-pressed={sort === value} onClick={() => setSort(value)}
            className={`min-h-11 rounded-full border border-line px-4 text-sm font-semibold ${sort === value ? 'bg-accent text-paper' : 'bg-sheet text-ink-2'}`}>{label}</button>
        ))}
      </div>
      <div role="region" aria-label="Matriz de confrontos OPlay" tabIndex={0} className="relative overflow-x-auto rounded-xl border border-line bg-sheet">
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
                {lines.length > 1 && <span className="block whitespace-nowrap text-xs text-ink-3">{lines.slice(1).map((line) => line === '1st' ? '1º' : line === '2nd' ? '2º' : line).join(' ')}</span>}
              </td>;
            })}
          </tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink-3">Deslize para ver a matriz.</p>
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
      <h1 className="font-display text-[2.4rem]">OPlayTCG</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-ink-2">
        Simulador · {snapshot.format} · Ranked, Top 20% · {number.format(snapshot.slice.n)} partidas.
        Dados independentes dos torneios e do Ranked deste site.
      </p>
      <p className="mt-2 text-xs text-ink-3">
        Atualizado na fonte em {updated} (Brasília).{' '}
        <a href={snapshot.url} className="font-semibold text-accent underline">Ver fonte</a>
      </p>
      {edition && edition !== snapshot.format && <p className="mt-2 text-sm text-ink-2">{`A edição selecionada é ${edition}; o retrato é de ${snapshot.format}.`}</p>}
      <div role="tablist" aria-label="Seções OPlay" className="mt-5 flex overflow-x-auto border-b border-line">
        {tabs.map((item, index) => (
          <button key={item.id} id={`oplay-tab-${item.id}`} type="button" role="tab" aria-selected={tab === item.id}
            aria-controls={`oplay-panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1}
            ref={(element) => { tabRefs.current[index] = element; }} onClick={() => setTab(item.id)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
            className={`min-h-11 shrink-0 border-b-2 px-4 text-sm font-semibold ${tab === item.id ? 'border-accent text-ink' : 'border-transparent text-ink-3 hover:text-ink'}`}>{item.label}</button>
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

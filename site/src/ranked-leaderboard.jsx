import { useRef, useState } from 'react';
import { leaderName } from './data.js';
import { DeckGrid, DeckListRow, DeckStats, Panel, Section, ds } from './ui.jsx';
import { LeaderIdentity, Table, cellClass, rateText } from './leader-table.jsx';

const number = new Intl.NumberFormat('pt-BR');
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const rating = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = (value) => `${decimal.format(value)}%`;
const date = (value) => new Date(value).toLocaleString('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
});
export function RankedMetadata({ timestamp, children }) {
  return <p className="mt-4 text-meta text-ink-3">Extraído em {date(timestamp)} (Brasília) · {children}</p>;
}
const flagImages = import.meta.glob('/node_modules/country-flag-icons/3x2/*.svg', {
  eager: true, query: '?url&no-inline', import: 'default',
});
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
const countryCodes = new Map([['taiwan, republic of china', 'TW'], ['macao', 'MO']]);
for (let first = 65; first <= 90; first++) {
  for (let second = 65; second <= 90; second++) {
    const code = String.fromCharCode(first, second);
    const name = regionNames.of(code);
    if (name && name !== code && flagImages[`/node_modules/country-flag-icons/3x2/${code}.svg`]) {
      countryCodes.set(name.toLowerCase(), code);
    }
  }
}
const countryFlag = (country) => {
  const code = countryCodes.get(country.toLowerCase());
  return flagImages[`/node_modules/country-flag-icons/3x2/${code}.svg`];
};

export function RankedDeck({ deck, cards }) {
  const entries = deck.cards.map((card) => ({ code: card.card, qty: card.qty }));
  const list = entries.some((card) => card.code === deck.leader)
    ? entries : [{ code: deck.leader, qty: 1 }, ...entries];
  return (
    <div className="space-y-4">
      <DeckGrid deck={list} leader={deck.leader} cards={cards} />
      <DeckStats deck={list} leader={deck.leader} cards={cards} />
      <details>
        <summary className="cursor-pointer text-label font-medium text-accent">Código da decklist</summary>
        <pre className="mt-2 overflow-x-auto rounded-box border border-line bg-paper p-3 text-meta text-ink-2">{deck.deck_code}</pre>
      </details>
    </div>
  );
}

function DeckDisclosure({ code, leader, decks, cards, open, onToggle }) {
  const name = cards[code]?.name ?? leader?.name ?? decks[0]?.leader_name ?? code;
  const deckDetail = (deck) => `${number.format(deck.games)} partidas com a lista · ${number.format(deck.deck_size)} cartas · Última partida: ${date(deck.last_played)} (Brasília)`;
  return (
    <DeckListRow open={open} onToggle={onToggle} hasDeck={decks.length > 0}
      actionLabel={`${open ? 'Fechar' : 'Ver lista'} de ${name} ${code}`}
      identity={<div className="min-w-0 flex-1">
        <LeaderIdentity code={code} cards={cards} nameOf={() => name} compact
          detail={<>
            <span className="block">{code} · {leader
              ? <><span className={`font-semibold ${rateText(leader.win_rate)}`}>{percent(leader.win_rate)}</span> vitórias · {number.format(leader.matches)} partidas com o líder</>
              : 'Estatísticas do líder indisponíveis'}</span>
            {decks.length === 1 && <span className="block">{deckDetail(decks[0])}</span>}
            {decks.length > 1 && <span className="block">{number.format(decks.length)} listas</span>}
          </>} />
      </div>}>
      {decks.map((deck, index) => <div key={index} className={index ? 'mt-6 border-t border-line pt-4' : ''}>
        {decks.length > 1 && <p className="mb-3 text-meta text-ink-3">Lista {index + 1} · {deckDetail(deck)}</p>}
        <RankedDeck deck={deck} cards={cards} />
      </div>)}
    </DeckListRow>
  );
}

function PlayerDetails({ player, cards, headingRef }) {
  const [openDecks, setOpenDecks] = useState(() => new Set());
  const leaders = new Map(player.top_leaders.map((leader) => [leader.leader, { leader, decks: [] }]));
  for (const deck of player.decklists) {
    if (!leaders.has(deck.leader)) leaders.set(deck.leader, { leader: null, decks: [] });
    leaders.get(deck.leader).decks.push(deck);
  }
  const withDecks = [...leaders].filter(([, group]) => group.decks.length > 0).map(([code]) => code);
  const allOpen = withDecks.length > 0 && withDecks.every((code) => openDecks.has(code));
  const toggleDeck = (code) => setOpenDecks((current) => {
    const next = new Set(current);
    if (next.has(code)) next.delete(code);
    else next.add(code);
    return next;
  });
  return (
    <section className="mt-8">
      <h2 ref={headingRef} tabIndex={-1} className="font-display text-title">Detalhes de {player.display_name}</h2>
      <p className="mt-1 text-meta text-ink-3">@{player.username} · {number.format(player.matches)} partidas · {rating.format(player.rating)} rating</p>
      <div className="mb-2 mt-5 flex items-center justify-between gap-2">
        <h3 className="text-label font-semibold text-ink-2">Líderes e decklists ({player.decklists.length})</h3>
        {withDecks.length > 0 && <button type="button" aria-expanded={allOpen} onClick={() => setOpenDecks(allOpen ? new Set() : new Set(withDecks))}
          className="min-h-11 font-bold text-accent hover:underline">{allOpen ? 'Fechar todas' : 'Abrir todas as listas'}</button>}
      </div>
      {leaders.size ? <Panel>
        {[...leaders].map(([code, group]) => <DeckDisclosure key={code} code={code} leader={group.leader} decks={group.decks} cards={cards}
          open={openDecks.has(code)} onToggle={() => toggleDeck(code)} />)}
      </Panel> : <p className="text-data text-ink-2">Nenhum líder ou decklist disponível para este jogador.</p>}
    </section>
  );
}

export function RankedLeaderboard({ leaderboard, scope, cards }) {
  const group = leaderboard[scope];
  const players = [...(scope === 'global' ? group.top100 : group.top20)].sort((a, b) => a.rank - b.rank);
  const [selected, setSelected] = useState(() => players[0]?.player_id ?? null);
  const headingRef = useRef(null);
  const player = players.find((item) => item.player_id === selected) ?? players[0];
  const nameOf = (code) => leaderName(code, cards);
  const selectPlayer = (id) => {
    setSelected(id);
    requestAnimationFrame(() => headingRef.current?.focus());
  };
  return (
    <>
      <RankedMetadata timestamp={scope === 'global' ? group.snapshot_at : leaderboard.snapshot_at}>
        {number.format(group.total_ranked_players)} jogadores classificados.
      </RankedMetadata>
      <Section title={scope === 'global' ? 'Top 100 global' : 'Top 20 Brasil'} aside="Jogadores do simulador">
        {players.length ? <>
          <Table label={scope === 'global' ? 'Ranking global de jogadores' : 'Ranking brasileiro de jogadores'}
            headings={['Pos.', 'Jogador', 'Líder mais jogado', 'Rating', 'WR', 'V-D', 'Partidas', 'País', 'Detalhes']}
            className="min-w-[800px]" fixedPosition>
            {players.map((item) => <tr key={item.player_id}>
              <td className={cellClass}>{item.rank}</td>
              <th scope="row" className={`${cellClass} font-normal`}>
                <span className="block font-semibold">{item.display_name}</span>
                <span className="block text-meta text-ink-3">@{item.username}</span>
              </th>
              <td className={cellClass}>{item.leader_most_played
                ? <LeaderIdentity code={item.leader_most_played} cards={cards} nameOf={nameOf} compact /> : '—'}</td>
              <td className={`${cellClass} whitespace-nowrap`}>{rating.format(item.rating)}</td>
              <td className={`${cellClass} ${rateText(item.win_rate)}`}>{percent(item.win_rate)}</td>
              <td className={`${cellClass} whitespace-nowrap`}>{number.format(item.wins)}-{number.format(item.losses)}</td>
              <td className={cellClass}>{number.format(item.matches)}</td>
              <td className={`${cellClass} whitespace-nowrap`}>{item.country
                ? (countryFlag(item.country)
                  ? <img src={countryFlag(item.country)} alt={item.country === 'Brazil' ? 'Brasil' : item.country}
                    title={item.country === 'Brazil' ? 'Brasil' : item.country} className="inline-block h-4 w-6 rounded-sm object-cover" />
                  : item.country)
                : '—'}</td>
              <td className={cellClass}><button type="button" onClick={() => selectPlayer(item.player_id)}
                aria-label={`Ver detalhes de ${item.display_name}`} className={ds.buttonOutline}>Ver detalhes</button></td>
            </tr>)}
          </Table>
          <p className="mt-2 text-meta text-ink-3">Deslize a tabela para ver todas as colunas.</p>
          {player && <PlayerDetails key={player.player_id} player={player} cards={cards} headingRef={headingRef} />}
        </> : <p role="status" className="text-data text-ink-2">Nenhum jogador disponível neste ranking.</p>}
      </Section>
    </>
  );
}

import { useRef, useState } from 'react';
import { leaderName } from './data.js';
import { DeckGrid, DeckStats, Section, ds } from './ui.jsx';
import { LeaderIdentity, Table, cellClass, rateText } from './leader-table.jsx';

const number = new Intl.NumberFormat('pt-BR');
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const rating = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = (value) => `${decimal.format(value)}%`;
const date = (value) => new Date(value).toLocaleString('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
});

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

function DeckDisclosure({ deck, cards }) {
  const [open, setOpen] = useState(false);
  const name = cards[deck.leader]?.name ?? deck.leader_name ?? deck.leader;
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)} className="rounded-box border border-line bg-sheet">
      <summary className="cursor-pointer px-3 py-3 text-data">
        <span className="font-semibold">{name}</span> <span className="text-ink-3">{deck.leader}</span>
        <span className="mt-1 block text-meta text-ink-2">{number.format(deck.games)} partidas · {number.format(deck.deck_size)} cartas · Última partida: {date(deck.last_played)} (Brasília)</span>
      </summary>
      {open && <div className="border-t border-line p-3"><RankedDeck deck={deck} cards={cards} /></div>}
    </details>
  );
}

function PlayerDetails({ player, cards, headingRef }) {
  const nameOf = (code) => cards[code]?.name ?? player.top_leaders.find((leader) => leader.leader === code)?.name ?? leaderName(code, cards);
  return (
    <section className="mt-8">
      <h2 ref={headingRef} tabIndex={-1} className="font-display text-title">Detalhes de {player.display_name}</h2>
      <p className="mt-1 text-meta text-ink-3">@{player.username} · {number.format(player.matches)} partidas · {rating.format(player.rating)} rating</p>
      <h3 className="mb-2 mt-5 text-label font-semibold text-ink-2">Líderes mais jogados</h3>
      {player.top_leaders.length ? <Table label={`Líderes de ${player.display_name}`} headings={['Líder', 'Vitórias', 'Partidas']} className="min-w-[400px]">
        {player.top_leaders.map((leader) => <tr key={leader.leader}>
          <th scope="row" className={`${cellClass} font-normal`}><LeaderIdentity code={leader.leader} cards={cards} nameOf={nameOf} compact /></th>
          <td className={`${cellClass} font-semibold ${rateText(leader.win_rate)}`}>{percent(leader.win_rate)}</td>
          <td className={cellClass}>{number.format(leader.matches)}</td>
        </tr>)}
      </Table> : <p className="text-data text-ink-2">Nenhum líder informado.</p>}
      <h3 className="mb-2 mt-5 text-label font-semibold text-ink-2">Decklists ({player.decklists.length})</h3>
      {player.decklists.length ? <div className="space-y-2">
        {player.decklists.map((deck, index) => <DeckDisclosure key={`${deck.leader}-${index}`} deck={deck} cards={cards} />)}
      </div> : <p className="text-data text-ink-2">Nenhuma decklist disponível para este jogador.</p>}
    </section>
  );
}

export function RankedLeaderboard({ leaderboard, scope, cards }) {
  const group = leaderboard[scope];
  const players = [...group.top20].sort((a, b) => a.rank - b.rank);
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
      <p className="mt-4 text-meta text-ink-3">
        {leaderboard.game_mode} · Extraído em {date(leaderboard.snapshot_at)} (Brasília) · {number.format(group.total_ranked_players)} jogadores classificados.
      </p>
      <Section title={scope === 'global' ? 'Top 20 global' : 'Top 20 Brasil'} aside="Jogadores do simulador">
        {players.length ? <>
          <Table label={scope === 'global' ? 'Ranking global de jogadores' : 'Ranking brasileiro de jogadores'}
            headings={['Pos.', 'Jogador', 'Líder mais jogado', 'Rating', 'WR', 'V-D', 'Partidas', 'País']}
            className="min-w-[800px]" fixedPosition>
            {players.map((item) => <tr key={item.player_id}>
              <td className={cellClass}>{item.rank}</td>
              <th scope="row" className={`${cellClass} font-normal`}>
                <span className="block font-semibold">{item.display_name}</span>
                <span className="block text-meta text-ink-3">@{item.username}</span>
                <button type="button" onClick={() => selectPlayer(item.player_id)}
                  aria-label={`Ver detalhes de ${item.display_name}`} className={`mt-1 ${ds.buttonOutline}`}>Ver detalhes</button>
              </th>
              <td className={cellClass}><LeaderIdentity code={item.leader_most_played} cards={cards} nameOf={nameOf} compact /></td>
              <td className={`${cellClass} whitespace-nowrap`}>{rating.format(item.rating)}</td>
              <td className={`${cellClass} ${rateText(item.win_rate)}`}>{percent(item.win_rate)}</td>
              <td className={`${cellClass} whitespace-nowrap`}>{number.format(item.wins)}-{number.format(item.losses)}</td>
              <td className={cellClass}>{number.format(item.matches)}</td>
              <td className={`${cellClass} whitespace-nowrap`}>{item.country === 'Brazil' ? 'Brasil' : item.country ?? '—'}</td>
            </tr>)}
          </Table>
          <p className="mt-2 text-meta text-ink-3">Deslize a tabela para ver todas as colunas.</p>
          {player && <PlayerDetails key={player.player_id} player={player} cards={cards} headingRef={headingRef} />}
        </> : <p role="status" className="text-data text-ink-2">Nenhum jogador disponível neste ranking.</p>}
      </Section>
    </>
  );
}

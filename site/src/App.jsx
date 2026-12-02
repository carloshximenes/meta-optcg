import { useEffect, useMemo, useState } from 'react';
import { loadCards, loadEdition, loadEditions } from './data.js';
import { Link, EmptyState } from './ui.jsx';
import { Dashboard, Tournaments, Tournament, Leaders, Leader, Decklists } from './pages.jsx';

/** Rota a partir do hash: #/OP18/torneio/abc?lider=OP09-042 */
function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { edition: parts[0] ?? null, page: parts[1] ?? '', id: parts[2] ?? null, query: new URLSearchParams(query) };
}

function useRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

const NAV = [
  { page: '', label: 'Dashboard' },
  { page: 'torneios', label: 'Torneios', match: ['torneio'] },
  { page: 'lideres', label: 'Líderes', match: ['lider'] },
  { page: 'decklists', label: 'Decklists' },
];

function Header({ edition, editions, page }) {
  const onEdition = (e) => {
    window.location.hash = `/${e.target.value}${page ? `/${page === 'torneio' ? 'torneios' : page === 'lider' ? 'lideres' : page}` : ''}`;
  };
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-zinc-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link to={`/${edition ?? ''}`} className="flex items-center gap-2 font-bold text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 text-sm">☠</span>
          <span>Meta OPTCG</span>
        </Link>
        <nav className="order-last -mx-1 flex w-full gap-1 overflow-x-auto text-sm sm:order-none sm:mx-0 sm:w-auto sm:flex-1">
          {NAV.map((n) => {
            const active = page === n.page || n.match?.includes(page);
            return (
              <Link
                key={n.page}
                to={`/${edition}${n.page ? `/${n.page}` : ''}`}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium ${active ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white'}`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        {editions.length > 0 && (
          <label className="ml-auto flex items-center gap-2 text-sm sm:ml-0">
            <span className="hidden text-zinc-400 md:inline">Edição</span>
            <select
              value={edition ?? ''}
              onChange={onEdition}
              className="rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 font-semibold text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {editions.map((e, i) => (
                <option key={e} value={e}>
                  {e}
                  {i === 0 ? ' (atual)' : ''}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </header>
  );
}

export default function App() {
  const route = useRoute();
  const [editions, setEditions] = useState(null);
  const [cards, setCards] = useState({});
  const [data, setData] = useState({});
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([loadEditions(), loadCards()])
      .then(([eds, cs]) => {
        setEditions(eds);
        setCards(cs);
      })
      .catch((e) => setError(e.message));
  }, []);

  const edition = route.edition && editions?.includes(route.edition) ? route.edition : editions?.[0] ?? null;

  // Sem edição (ou edição inexistente) na URL: vai para a mais recente.
  useEffect(() => {
    if (editions?.length && route.edition !== edition) window.location.replace(`#/${edition}`);
  }, [editions, route.edition, edition]);

  useEffect(() => {
    if (edition && !data[edition]) {
      loadEdition(edition)
        .then((d) => setData((prev) => ({ ...prev, [edition]: d })))
        .catch((e) => setError(e.message));
    }
  }, [edition, data]);

  const current = edition ? data[edition] : null;
  const ctx = useMemo(() => ({ edition, cards, data: current, query: route.query }), [edition, cards, current, route.query]);

  let body;
  if (error) body = <EmptyState>{error}</EmptyState>;
  else if (editions && !editions.length) body = <EmptyState>Ainda não há dados. Rode a sincronização com uma edição.</EmptyState>;
  else if (!current) body = <div className="py-24 text-center text-zinc-500">Carregando…</div>;
  else {
    const pages = {
      '': <Dashboard {...ctx} />,
      torneios: <Tournaments {...ctx} />,
      torneio: <Tournament {...ctx} id={route.id} />,
      lideres: <Leaders {...ctx} />,
      lider: <Leader {...ctx} code={route.id} />,
      decklists: <Decklists {...ctx} />,
    };
    body = pages[route.page] ?? <EmptyState>Página não encontrada.</EmptyState>;
  }

  return (
    <>
      <Header edition={edition} editions={editions ?? []} page={route.page} />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6">{body}</main>
      <footer className="border-t border-white/10 py-6 text-center text-xs text-zinc-500">
        Dados de torneios: <a className="underline hover:text-zinc-300" href="https://deckbuilder.egmanevents.com">Egman Deck Builder</a> · atualizado
        automaticamente de hora em hora · Card images © Bandai
      </footer>
    </>
  );
}

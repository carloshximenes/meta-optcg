import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { loadCards, loadEdition, loadEditions, loadOplay, loadRanked, loadRankedLeaderboard } from './data.js';
import { Link, EmptyState, Icon, ds } from './ui.jsx';
import { Dashboard, Tournaments, Tournament, Leaders, Leader, Oplay, Ranked } from './pages.jsx';

/** Rota a partir do hash: #/OP18/torneio/abc?lider=OP09-042 */
function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { edition: parts[0] ?? null, page: parts[1] ?? '', id: parts[2] ?? null, query: new URLSearchParams(query) };
}

// Posição de rolagem por endereço: voltar restaura onde a pessoa estava; um link novo começa do topo.
const scrollByHash = new Map();
let linkClicked = false;
let pendingScroll = null;

/** Depois que a página nova está no DOM, aplica a rolagem pendente. */
function useApplyScroll(dep) {
  useLayoutEffect(() => {
    if (!pendingScroll) return;
    const { y, done } = pendingScroll;
    pendingScroll = null;
    window.scrollTo(0, y);
    done();
  }, [dep]);
}
const pathOf = (h) => h.split('?')[0];

function useRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    let current = pathOf(window.location.hash);
    const onScroll = () => current && scrollByHash.set(current, window.scrollY);
    const onClick = (e) => {
      if (e.target.closest?.('a[href^="#"]')) linkClicked = true;
    };
    const onChange = () => {
      current = null; // ignora rolagens da troca de página até restaurar
      const next = pathOf(window.location.hash);
      setRoute(parseHash());
      const y = linkClicked ? 0 : scrollByHash.get(next) ?? 0;
      linkClicked = false;
      pendingScroll = { y, done: () => (current = next) };
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('click', onClick, true);
    window.addEventListener('hashchange', onChange);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('hashchange', onChange);
    };
  }, []);
  return route;
}

const NAV = [
  { page: '', label: 'Meta', icon: 'meta' },
  { page: 'torneios', label: 'Torneios', icon: 'torneios', match: ['torneio'] },
  { page: 'lideres', label: 'Líderes', icon: 'lideres', match: ['lider'] },
  { page: 'ranked', label: 'Ranked', icon: 'ranked' },
  { page: 'oplay', label: 'OPlay', icon: 'oplay' },
];

const isActive = (n, page) => page === n.page || n.match?.includes(page);

function Header({ edition, editions, page }) {
  const onEdition = (e) => {
    window.location.hash = `/${e.target.value}${page ? `/${page === 'torneio' ? 'torneios' : page === 'lider' ? 'lideres' : page}` : ''}`;
  };
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-[1452px] items-center gap-6 px-4">
        <Link to={`/${edition ?? ''}`} className="font-display text-display" aria-label="Meta OPTCG, início">
          Meta <span className="text-accent">OPTCG</span>
        </Link>
        <nav className="hidden h-full items-center gap-1 md:flex" aria-label="Seções">
          {NAV.map((n) => {
            const active = isActive(n, page);
            return (
              <Link
                key={n.page}
                to={`/${edition}${n.page ? `/${n.page}` : ''}`}
                aria-current={active ? 'page' : undefined}
                className={`my-auto flex h-11 items-center border-b-2 px-3 text-ui font-semibold ${active ? 'border-accent text-ink' : 'border-transparent text-ink-3 hover:text-ink'}`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        {editions.length > 0 && (
          <label className="relative ml-auto flex items-center">
            <span className="sr-only">Edição</span>
            <select
              value={edition ?? ''}
              onChange={onEdition}
              className={`h-9 appearance-none py-0 pl-3 pr-8 text-label font-medium ${ds.control}`}
            >
              {editions.map((e, i) => (
                <option key={e} value={e}>
                  {e}
                  {i === 0 ? ' (atual)' : ''}
                </option>
              ))}
            </select>
            <Icon name="down" className="pointer-events-none absolute right-2.5 h-4 w-4 text-ink-3" />
          </label>
        )}
      </div>
    </header>
  );
}

/** Navegação inferior no celular: seções ao alcance do polegar. */
function BottomNav({ edition, page }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label="Seções"
    >
      <div className="grid grid-cols-5 gap-1 px-2 py-1.5">
        {NAV.map((n) => {
          const active = isActive(n, page);
          return (
            <Link
              key={n.page}
              to={`/${edition}${n.page ? `/${n.page}` : ''}`}
              aria-current={active ? 'page' : undefined}
              className={`flex h-13 flex-col items-center justify-center gap-0.5 border-t-2 text-meta font-semibold ${active ? 'border-accent bg-sheet-2 text-ink' : 'border-transparent text-ink-3'}`}
            >
              <Icon name={n.icon} className="h-5 w-5" />
              {n.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function Loading() {
  return (
    <div aria-busy="true" aria-label="Carregando dados">
      <div className="h-7 w-40 rounded-box bg-sheet-2" />
      <div className="mt-2 h-4 w-64 rounded-box bg-sheet-2" />
      <div className="mt-5 space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-box bg-sheet" />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const [editions, setEditions] = useState(null);
  const [cards, setCards] = useState({});
  const [data, setData] = useState({});
  const [error, setError] = useState(null);
  const [ranked, setRanked] = useState(null);
  const [rankedError, setRankedError] = useState(null);
  const [oplay, setOplay] = useState(undefined);
  const [oplayError, setOplayError] = useState(null);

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

  useEffect(() => {
    if (route.page === 'ranked' && ranked === null && !rankedError) {
      Promise.all([loadRanked(), loadRankedLeaderboard()])
        .then(([snapshots, leaderboard]) => setRanked({ snapshots, leaderboard }))
        .catch((e) => setRankedError(e.message));
    }
  }, [route.page, ranked, rankedError]);

  useEffect(() => {
    if (route.page === 'oplay' && oplay === undefined && !oplayError) {
      loadOplay().then(setOplay).catch((e) => setOplayError(e.message));
    }
  }, [route.page, oplay, oplayError]);

  useEffect(() => {
    let title = 'Meta OPTCG';
    if (edition) {
      const t = route.page === 'torneio' && current?.tournaments.find((x) => x.id === route.id);
      const name =
        route.page === 'torneios' ? 'Torneios' : route.page === 'lideres' ? 'Líderes' : route.page === 'ranked' ? 'Ranked' : route.page === 'oplay' ? 'OPlay' : t ? t.name : route.page === 'lider' ? cards[route.id]?.name ?? route.id : 'Meta agora';
      title = `${name} · ${edition} · Meta OPTCG`;
    }
    document.title = title;
  }, [edition, route.page, route.id, current, cards]);
  useApplyScroll(window.location.hash.split('?')[0] + (current ? '1' : '0'));
  const ctx = useMemo(() => ({ edition, cards, data: current, query: route.query }), [edition, cards, current, route.query]);

  let body;
  if (error)
    body = (
      <EmptyState action={<button type="button" onClick={() => window.location.reload()} className={ds.buttonOutline}>Tentar de novo</button>}>
        Não consegui carregar os dados. Confira a conexão e tente de novo. ({error})
      </EmptyState>
    );
  else if (editions && !editions.length) body = <EmptyState>Ainda não há dados. Rode a sincronização com uma edição.</EmptyState>;
  else if (!current) body = <Loading />;
  else {
    const pages = {
      '': <Dashboard {...ctx} />,
      torneios: <Tournaments {...ctx} />,
      torneio: <Tournament key={route.id} {...ctx} id={route.id} />,
      lideres: <Leaders {...ctx} />,
      lider: <Leader key={route.id} {...ctx} code={route.id} />,
      ranked: rankedError
        ? <EmptyState action={<button type="button" onClick={() => setRankedError(null)} className={ds.buttonOutline}>Tentar de novo</button>}>Não consegui carregar os dados Ranked. ({rankedError})</EmptyState>
        : ranked === null ? <Loading /> : <Ranked snapshots={ranked.snapshots} leaderboard={ranked.leaderboard} cards={cards} />,
      oplay: oplayError
        ? <EmptyState action={<button type="button" onClick={() => setOplayError(null)} className={ds.buttonOutline}>Tentar de novo</button>}>Não consegui carregar os dados OPlay. ({oplayError})</EmptyState>
        : oplay === undefined ? <Loading /> : <Oplay snapshot={oplay} cards={cards} edition={edition} />,
    };
    body = pages[route.page] ?? (
      <EmptyState action={<Link to={`/${edition}`} className="font-bold text-accent underline">Voltar ao meta</Link>}>Página não encontrada.</EmptyState>
    );
  }

  return (
    <>
      <Header edition={edition} editions={editions ?? []} page={route.page} />
      <main className="mx-auto max-w-[1452px] px-4 pb-28 pt-5 md:pb-16 md:pt-7">{body}</main>
      <footer className="mx-auto max-w-[1452px] border-t border-line px-4 pb-24 pt-4 text-data leading-relaxed text-ink-2 md:pb-6">
        Dados de torneios: <a className="font-semibold underline" href="https://deckbuilder.egmanevents.com">Egman Deck Builder</a>, conferidos de hora em hora.
        Imagens das cartas © Bandai. Site de fãs, sem vínculo oficial.
      </footer>
      {edition && <BottomNav edition={edition} page={route.page} />}
    </>
  );
}

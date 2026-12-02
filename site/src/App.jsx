import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { loadCards, loadEdition, loadEditions } from './data.js';
import { Link, EmptyState, Icon } from './ui.jsx';
import { Dashboard, Tournaments, Tournament, Leaders, Leader } from './pages.jsx';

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
];

const isActive = (n, page) => page === n.page || n.match?.includes(page);

function Header({ edition, editions, page }) {
  const onEdition = (e) => {
    window.location.hash = `/${e.target.value}${page ? `/${page === 'torneio' ? 'torneios' : page === 'lider' ? 'lideres' : page}` : ''}`;
  };
  return (
    <header className="sticky top-0 z-30 bg-band text-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
        <Link to={`/${edition ?? ''}`} className="font-display text-[1.65rem] uppercase tracking-[-0.01em]" aria-label="Meta OPTCG, início">
          Meta <span className="text-mark">OPTCG</span>
        </Link>
        <nav className="hidden h-full items-stretch gap-1 md:flex" aria-label="Seções">
          {NAV.map((n) => {
            const active = isActive(n, page);
            return (
              <Link
                key={n.page}
                to={`/${edition}${n.page ? `/${n.page}` : ''}`}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center border-b-4 px-3 pt-1 text-sm font-bold uppercase tracking-wide ${active ? 'border-mark text-white' : 'border-transparent text-white/80 hover:text-white'}`}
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
              className="h-10 appearance-none rounded-[2px] border-2 border-ink bg-sheet py-0 pl-3 pr-8 font-display text-lg uppercase text-ink"
            >
              {editions.map((e, i) => (
                <option key={e} value={e}>
                  {e}
                  {i === 0 ? ' (atual)' : ''}
                </option>
              ))}
            </select>
            <Icon name="down" className="pointer-events-none absolute right-2 h-4 w-4 text-ink" />
          </label>
        )}
      </div>
    </header>
  );
}

/** Navegação inferior no celular: as três seções sempre ao alcance do polegar. */
function BottomNav({ edition, page }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-sheet pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label="Seções"
    >
      <div className="grid grid-cols-3">
        {NAV.map((n) => {
          const active = isActive(n, page);
          return (
            <Link
              key={n.page}
              to={`/${edition}${n.page ? `/${n.page}` : ''}`}
              aria-current={active ? 'page' : undefined}
              className={`flex h-14 flex-col items-center justify-center gap-0.5 border-t-4 text-xs font-bold uppercase tracking-wide ${active ? 'border-band text-band' : 'border-transparent text-ink-2'}`}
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
      <div className="h-7 w-40 rounded-[2px] bg-rule" />
      <div className="mt-2 h-4 w-64 rounded-[2px] bg-rule" />
      <div className="mt-5 space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="tone h-16 rounded-[2px] border-2 border-rule" style={{ '--tone-a': 'var(--color-rule)' }} />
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
    let title = 'Meta OPTCG';
    if (edition) {
      const t = route.page === 'torneio' && current?.tournaments.find((x) => x.id === route.id);
      const name =
        route.page === 'torneios' ? 'Torneios' : route.page === 'lideres' ? 'Líderes' : t ? t.name : route.page === 'lider' ? cards[route.id]?.name ?? route.id : 'Meta agora';
      title = `${name} · ${edition} · Meta OPTCG`;
    }
    document.title = title;
  }, [edition, route.page, route.id, current, cards]);
  useApplyScroll(window.location.hash.split('?')[0] + (current ? '1' : '0'));
  const ctx = useMemo(() => ({ edition, cards, data: current, query: route.query }), [edition, cards, current, route.query]);

  let body;
  if (error)
    body = (
      <EmptyState action={<button type="button" onClick={() => window.location.reload()} className="min-h-11 rounded-[2px] border-2 border-ink bg-sheet px-4 font-bold">Tentar de novo</button>}>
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
    };
    body = pages[route.page] ?? (
      <EmptyState action={<Link to={`/${edition}`} className="font-bold text-band underline">Voltar ao meta</Link>}>Página não encontrada.</EmptyState>
    );
  }

  return (
    <>
      <Header edition={edition} editions={editions ?? []} page={route.page} />
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:pb-16 md:pt-7">{body}</main>
      <footer className="mx-auto max-w-6xl border-t-2 border-ink px-4 pb-24 pt-4 text-xs leading-relaxed text-ink-2 md:pb-6">
        Dados de torneios: <a className="font-semibold underline" href="https://deckbuilder.egmanevents.com">Egman Deck Builder</a>, conferidos de hora em hora.
        Imagens das cartas © Bandai. Site de fãs, sem vínculo oficial.
      </footer>
      {edition && <BottomNav edition={edition} page={route.page} />}
    </>
  );
}

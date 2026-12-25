import { lazy, Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { LibraryContext, useMyList } from './hooks/useLibrary';
import useResource from './hooks/useResource';
import useWatched from './hooks/useWatched';
import { title } from './utils/tmdb';
import Navbar from './components/Navbar';
import Search from './components/Search';
import Home from './components/Home';
import Catalog from './components/Catalog';
import Spinner from './components/Spinner';

const ExpandedCard = lazy(() => import('./components/ExpandedCard'));

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isSignedIn } = useUser();
  const { isWatched, toggleWatched, watchedCount, watchedItems } = useWatched();
  const library = useMyList(user?.id);
  const { section = 'home', ...params } = Object.fromEntries(new URLSearchParams(location.search));
  const selected = location.pathname.match(/^\/(movie|tv)\/(\d+)/);
  const movies = useResource('genre/movie/list?language=en');
  const shows = useResource('genre/tv/list?language=en');
  const genres = {
    movie: movies.data?.genres || [{ id: 28, name: 'Action' }],
    tv: shows.data?.genres || [{ id: 10759, name: 'Action & Adventure' }],
  };

  function browse(section, filters = {}) {
    const search = new URLSearchParams({ section });
    for (const [key, value] of Object.entries(filters)) {
      if (value) search.set(key, value);
    }
    navigate(section === 'home' ? '/' : '/?' + search);
    window.scrollTo(0, 0);
  }

  function open(item, startPlaying = false) {
    const slug = title(item).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    navigate(`/${item.media_type}/${item.id}/${slug}${location.search}`, { state: { fromCatalog: true, startPlaying } });
  }

  function close() {
    if (location.state?.fromCatalog) navigate(-1);
    else navigate('/' + location.search, { replace: true });
  }

  return <LibraryContext.Provider value={{ ...library, isWatched, open, browse }}>
    <Navbar section={selected ? null : section} watchedCount={watchedCount} />
    <div inert={Boolean(selected)}>
      <Search key={location.search} section={section} query={params.query || ''} />
      <main>
        {section === 'home' ? <Home genres={genres} />
          : <Catalog key={location.search} section={section} params={params} genres={genres} watchedItems={watchedItems} />}
      </main>
      {library.storageError && <p role="alert" className="storage-error">My List changes will only last until you reload.</p>}
    </div>
    {selected && <Suspense fallback={<div className="loading-screen"><Spinner /></div>}>
      <ExpandedCard key={selected[0]} mediaType={selected[1]} mediaId={Number(selected[2])}
        startPlaying={Boolean(location.state?.startPlaying)} onClose={close} isWatched={isSignedIn && isWatched(selected[1], selected[2])}
        onToggleWatched={isSignedIn ? toggleWatched : null} />
    </Suspense>}
  </LibraryContext.Provider>;
}

import { useEffect, useRef, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useLibrary } from '../hooks/useLibrary';
import { updateSearchCount } from '../appwrite';
import { collections, discoverPath, mediaKey, mediaPage, request, searchPath } from '../utils/tmdb';
import MovieCard from './MovieCard';
import Spinner from './Spinner';

function usePages(path, query, manual) {
  const { user } = useUser();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const sentinel = useRef(null);

  useEffect(() => {
    if (!path || error) return;
    let active = true;
    setLoading(true);
    mediaPage(path, page).then(result => {
      if (!active) return;
      setItems(prev => {
        const entries = page === 1 ? result.items : [...prev, ...result.items];
        return [...new Map(entries.map(item => [mediaKey(item), item])).values()];
      });
      setMore(page < result.pages);
      if (query && page === 1 && result.items.length) {
        updateSearchCount(query, result.items[0], user?.id);
      }
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [path, page, query, user?.id, error]);

  useEffect(() => {
    if (manual || loading || error || !more) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setPage(n => n + 1);
    }, { rootMargin: '350px' });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [manual, more, loading, error]);

  return { items, error, retry: () => setError(false), loading, sentinel, more, next: () => setPage(n => n + 1) };
}

function useWatchedMedia(watchedItems, enabled) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    Promise.all(watchedItems.map(({ mediaType, mediaId }) =>
      request(`${mediaType}/${mediaId}`).then(data => ({ ...data, media_type: mediaType })).catch(() => null)
    )).then(results => {
      if (active) setItems(results.filter(Boolean));
    });
    return () => { active = false; };
  }, [enabled, watchedItems]);
  return items;
}

const labels = {
  list: 'My List', watched: 'Watched', discover: 'Discover', picks: 'Top picks',
  streaming: 'Popular on streaming', search: 'Search',
};

export default function Catalog({ section, params, genres, watchedItems }) {
  const { browse, items: saved } = useLibrary();
  const { query, genre, provider } = params;
  const collection = collections[section];
  const type = collection?.type || (['movie', 'tv'].includes(params.type) ? params.type : '');
  const library = section === 'list' || section === 'watched';
  const watched = useWatchedMedia(watchedItems, section === 'watched');
  const discover = ['discover', 'picks', 'streaming', 'movies', 'shows'].includes(section);
  const path = library ? null
    : query ? searchPath(query, type)
    : discover && (genre || type) ? discoverPath(type || 'all', genre, provider)
    : collection?.path || collections.trending.path;
  // Search and curated feeds don't support server-side genre filters.
  // Don't automatically request hundreds of pages when a filter is sparse.
  const manual = !discover && Boolean(genre || (!query && type && !collection?.type));
  const feed = usePages(path, query, manual);
  const items = section === 'watched' ? watched : section === 'list' ? saved : feed.items;
  const loading = library ? !items : feed.loading;
  const filtered = items?.filter(item => (!type || item.media_type === type) &&
    (!genre || item.genre_ids?.includes(+genre) || item.genres?.some(g => g.id === +genre)));
  const allGenres = [...new Map([...genres.movie, ...genres.tv].map(g => [g.id, g])).values()]
    .sort((a, b) => a.name.localeCompare(b.name));
  const options = type ? genres[type] : allGenres;
  const heading = query ? `Results for “${query}”` : collection?.label || labels[section];

  return <section className="catalog">
    <div className="catalog-header">
      <h1>{heading}</h1>
      <div className="filters">
        {!collection?.type && <select aria-label="Media type" value={type}
          onChange={e => browse(section, { ...params, type: e.target.value, genre: '' })}>
          {!['streaming', 'picks'].includes(section) && <option value="">All titles</option>}
          <option value="movie">Movies</option>
          <option value="tv">TV Shows</option>
        </select>}
        {section !== 'anime' && <select aria-label="Genre" value={genre || ''}
          onChange={e => browse(section, { ...params, genre: e.target.value })}>
          <option value="">All genres</option>
          {options.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>}
      </div>
    </div>
    {section === 'search' && !query && <h2>Trending</h2>}
    <div className="catalog-grid">
      {filtered?.map(item => <MovieCard key={mediaKey(item)} item={item} />)}
    </div>
    {!library && <div ref={feed.sentinel} />}
    {manual && feed.more && !loading && !feed.error &&
      <button className="pill mx-auto mt-6" onClick={feed.next}>Load more titles</button>}
    {loading ? <Spinner /> : feed.error ? <button className="retry" onClick={feed.retry}>Couldn’t load titles. Retry</button>
      : !filtered?.length && !feed.more && <p className="empty">
        {section === 'list' && !saved.length ? 'Save movies and shows with the bookmark button to find them here.'
          : section === 'watched' && !items?.length ? 'Your watched titles will appear here.'
          : 'No matching titles. Try a different search or filter.'}
      </p>}
  </section>;
}

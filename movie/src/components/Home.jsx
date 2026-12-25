import { useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { useLibrary } from '../hooks/useLibrary';
import { useMedia } from '../hooks/useResource';
import { collections, discoverPath, image, mediaKey, title, year } from '../utils/tmdb';
import Hero from './Hero';
import MovieCard from './MovieCard';

function Arrows({ track }) {
  const scroll = direction => track.current.scrollBy({
    left: direction * track.current.clientWidth * 0.9, behavior: 'smooth',
  });
  return <div className="arrows">
    <button aria-label="Scroll left" onClick={() => scroll(-1)}><ChevronLeft size={16} /></button>
    <button aria-label="Scroll right" onClick={() => scroll(1)}><ChevronRight size={16} /></button>
  </div>;
}

function Posters({ items, ranked = false, track }) {
  return <div className="track" ref={track}>
    {items ? items.filter(item => ranked || item.poster_path).map((item, i) =>
      <MovieCard key={mediaKey(item)} item={item} rank={ranked && i + 1} />
    ) : Array.from({ length: 9 }, (_, i) => <div className="poster skeleton" key={i} />)}
  </div>;
}

function Shelf({ section, genres }) {
  const { browse } = useLibrary();
  const track = useRef(null);
  const [type, setType] = useState('movie');
  const [genre, setGenre] = useState('28');
  const [provider, setProvider] = useState('8');
  const picks = section === 'picks';
  const streaming = section === 'streaming';
  const collection = collections[section];
  const options = picks ? { genre, type } : streaming ? { provider, type } : {};
  const { data, error, retry } = useMedia(collection?.path || discoverPath(type, options.genre, options.provider));
  const choices = picks ? genres[type] : [
    { id: 8, name: 'Netflix' }, { id: 337, name: 'Disney+' },
    { id: 9, name: 'Prime Video' }, { id: 15, name: 'Hulu' },
  ];

  return <section className="shelf">
    <div className="shelf-header">
      <h2>{collection?.label || (picks ? 'Top picks in' : 'Popular on')}</h2>
      {!collection && <>
        <label className={picks ? 'picker' : 'picker service'}>
          <span>{choices.find(choice => String(choice.id) === (picks ? genre : provider))?.name}</span>
          <ChevronDown size={14} />
          <select value={picks ? genre : provider} aria-label={picks ? 'Top picks genre' : 'Streaming service'}
            onChange={e => {
              if (picks) setGenre(e.target.value);
              else setProvider(e.target.value);
              track.current.scrollLeft = 0;
            }}>
            {choices.map(choice => <option key={choice.id} value={choice.id}>{choice.name}</option>)}
          </select>
        </label>
        <div className="segments">
          {['movie', 'tv'].map(value => <button key={value} aria-pressed={type === value}
            onClick={() => {
              if (type === value) return;
              setType(value);
              setGenre(value === 'movie' ? '28' : '10759');
              track.current.scrollLeft = 0;
            }}>{value === 'movie' ? 'Movies' : 'Shows'}</button>)}
        </div>
      </>}
      <button className="see-all" onClick={() => browse(section, options)}>See all</button>
      <Arrows track={track} />
    </div>
    {error && <button className="retry" onClick={retry}>Couldn’t load titles. Retry</button>}
    <Posters items={error ? [] : data?.items} track={track} />
  </section>;
}

function Rankings({ today }) {
  const { open } = useLibrary();
  const [week, setWeek] = useState(false);
  const weekly = useMedia(week ? 'trending/all/week' : null);
  const { data, error, retry } = week ? weekly : today;
  const items = data?.items.slice(0, 10);
  const track = useRef(null);
  return <section className="rankings">
    <div className="shelf-header">
      <h2>Top 10</h2>
      <div className="period">
        {['Today', 'Week'].map((label, i) => <button key={label} aria-pressed={week === Boolean(i)}
          onClick={() => { setWeek(Boolean(i)); track.current.scrollLeft = 0; }}>{label}</button>)}
      </div>
      <Arrows track={track} />
    </div>
    {error && <button className="retry" onClick={retry}>Retry rankings</button>}
    <Posters track={track} items={error ? [] : items} ranked />
    <div className="chart">
      {items?.map((item, i) =>
        <button key={mediaKey(item)} onClick={() => open(item)}>
          {item.backdrop_path && <img src={image(item.backdrop_path, 'w300')} alt="" loading="lazy" />}
          <span className="rank">{i + 1}</span>
          <span className="chart-info">
            <strong>{title(item)}</strong>
            <small><span><Star size={10} fill="currentColor" />{item.vote_average.toFixed(1)}</span>
              {year(item)} <span>{item.media_type === 'tv' ? 'Series' : 'Movie'}</span>
            </small>
          </span>
        </button>
      )}
    </div>
  </section>;
}

export default function Home({ genres }) {
  const today = useMedia(collections.trending.path);
  const featured = today.data?.items.filter(m => m.backdrop_path && m.overview).slice(0, 6) || [];
  const movie = featured.findIndex(m => m.media_type === 'movie');
  if (movie > 0) featured.unshift(...featured.splice(movie, 1));

  return <>
    <Hero items={featured} error={today.error} retry={today.retry} />
    <div className="home-content">
      <Rankings today={today} />
      <div className="shelves">
        {['picks', 'trending', 'streaming', 'shows', 'movies', 'cinemas', 'bestTV', 'bestMovies', 'upcoming']
          .map(section => <Shelf key={section} section={section} genres={genres} />)}
      </div>
    </div>
  </>;
}

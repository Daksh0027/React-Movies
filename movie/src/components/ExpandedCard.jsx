import { useState, useEffect, useRef } from 'react';
import { SignInButton } from '@clerk/clerk-react';
import { Check, CircleCheck, Play, Plus, Star, X } from 'lucide-react';
import { useLibrary } from '../hooks/useLibrary';
import useResource from '../hooks/useResource';
import { detailsPath, image } from '../utils/tmdb';
import Spinner from './Spinner';
import TitleArtwork from './TitleArtwork';

const formatCurrency = (number) => {
  if (number > 0) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(number);
  }
  return 'N/A';
};

const formatRuntime = (minutes) => {
  if (!minutes) return 'N/A';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
};

const servers = [
  { id: 'vidsrc_pro', name: 'VidSrc Pro (Primary)' },
  { id: 'vidsrc_xyz', name: 'VidSrc.xyz' },
  { id: 'imdb_su', name: 'imdb.su' },
  { id: 'vidlink_pro', name: 'VidLink.pro' },
  { id: 'embed_su', name: 'Embed.su' },
  { id: 'vidsrc_to', name: 'VidSrc.to' },
  { id: 'vidsrc_cc', name: 'VidSrc.cc' },
  { id: 'vidsrc_me', name: 'VidSrc.me' },
  { id: 'vidsrc_net', name: 'VidSrc.net' },
  { id: 'vidsrc_icu', name: 'VidSrc.icu' },
  { id: '2embed', name: '2embed.cc' },
  { id: 'moviesapi', name: 'MoviesAPI' },
  { id: 'smashystream', name: 'SmashyStream' },
  { id: 'autoembed', name: 'AutoEmbed' },
  { id: 'multiembed', name: 'MultiEmbed' },
];

const getServerUrl = (serverId, mediaType, mediaId, imdbId, selectedSeason, selectedEpisode) => {
  if (!imdbId) return '';
  switch (serverId) {
    case 'imdb_su':
      return `https://imdb.su/title/${imdbId}/`;
    case 'vidlink_pro':
      return `https://vidlink.pro/${mediaType}/${mediaId}${mediaType === 'tv' ? `/${selectedSeason}/${selectedEpisode}` : ''}`;
    case 'embed_su':
      return `https://embed.su/embed/${mediaType}/${imdbId}${mediaType === 'tv' ? `/${selectedSeason}/${selectedEpisode}` : ''}`;
    case 'vidsrc_to':
      return `https://vidsrc.to/embed/${mediaType}/${imdbId}${mediaType === 'tv' ? `/${selectedSeason}/${selectedEpisode}` : ''}`;
    case 'vidsrc_cc':
      return `https://vidsrc.cc/v2/embed/${mediaType}/${imdbId}${mediaType === 'tv' ? `/${selectedSeason}/${selectedEpisode}` : ''}`;
    case 'vidsrc_pro':
      return `https://vidsrc.pro/embed/${mediaType}/${imdbId}${mediaType === 'tv' ? `/${selectedSeason}-${selectedEpisode}` : ''}`;
    case 'vidsrc_xyz':
      return `https://vidsrc.xyz/embed/${mediaType}/${imdbId}${mediaType === 'tv' ? `/${selectedSeason}-${selectedEpisode}` : ''}`;
    case 'vidsrc_me':
      return `https://vidsrc.me/embed/${mediaType}/${imdbId}${mediaType === 'tv' ? `/${selectedSeason}-${selectedEpisode}` : ''}`;
    case 'vidsrc_net':
      return `https://vidsrc.net/embed/${mediaType}/${imdbId}${mediaType === 'tv' ? `?season=${selectedSeason}&episode=${selectedEpisode}` : ''}`;
    case 'vidsrc_icu':
      return `https://vidsrc.icu/embed/${mediaType}/${imdbId}${mediaType === 'tv' ? `/${selectedSeason}-${selectedEpisode}` : ''}`;
    case '2embed':
      return `https://www.2embed.cc/embed/${imdbId}${mediaType === 'tv' ? `&s=${selectedSeason}&e=${selectedEpisode}` : ''}`;
    case 'moviesapi':
      return `https://moviesapi.club/${mediaType}/${imdbId}${mediaType === 'tv' ? `-${selectedSeason}-${selectedEpisode}` : ''}`;
    case 'smashystream':
      return `https://embed.smashystream.com/playere.php?tmdb=${mediaId}${mediaType === 'tv' ? `&season=${selectedSeason}&episode=${selectedEpisode}` : ''}`;
    case 'autoembed':
      return `https://player.autoembed.cc/embed/${mediaType}/${imdbId}${mediaType === 'tv' ? `/${selectedSeason}/${selectedEpisode}` : ''}`;
    case 'multiembed':
      return `https://multiembed.mov/?video_id=${imdbId}${mediaType === 'tv' ? `&s=${selectedSeason}&e=${selectedEpisode}` : ''}`;
    default:
      return `https://vidsrc.pro/embed/${mediaType}/${imdbId}`;
  }
};


export default function ExpandedCard({ mediaId, mediaType, onClose, isWatched, onToggleWatched, startPlaying }) {
  const { data: details, error, retry } = useResource(detailsPath(mediaType, mediaId));
  const { saved, toggleSaved } = useLibrary();
  const [playing, setPlaying] = useState(startPlaying);
  const [selectedServer, setSelectedServer] = useState('vidsrc_pro');
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const player = useRef(null);
  const closeButton = useRef(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, []);

  useEffect(() => {
    const handleKeyDown = event => {
      if (event.key === 'Escape' && !event.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (playing) player.current?.scrollIntoView({ block: 'center' });
    else closeButton.current?.focus({ preventScroll: true });
  }, [playing, details]);

  if (!details) return <div className="loading-screen" onClick={onClose}>
    {error ? <div className="flex gap-3">
      <button className="pill" onClick={event => { event.stopPropagation(); retry(); }}>Retry details</button>
      <button className="pill" onClick={event => { event.stopPropagation(); onClose(); }}>Close</button>
    </div> : <Spinner />}
  </div>;

  const { backdrop_path, poster_path, name, title: movieTitle, release_date, first_air_date, vote_average, genres } = details;
  const item = { id: mediaId, media_type: mediaType, poster_path, name, title: movieTitle,
    release_date, first_air_date, vote_average, genre_ids: genres?.map(g => g.id) };
  const imdbId = details.external_ids?.imdb_id;
  const title = movieTitle || name;
  const runtime = details.runtime || details.episode_run_time?.[0];
  const releaseDate = release_date || first_air_date;
  const cast = (details.credits?.cast || []).slice(0, 12);
  const creator = mediaType === 'movie' ? details.credits?.crew.find(person => person.job === 'Director')?.name
    : details.created_by?.map(person => person.name).join(', ');
  const seasonsList = details.seasons || [];
  const season = seasonsList.find(s => s.season_number === selectedSeason);
  const playerUrl = getServerUrl(selectedServer, mediaType, mediaId, imdbId, selectedSeason, selectedEpisode);

  return <article className="detail" aria-label={title}>
    <button className="bell close-detail" ref={closeButton} onClick={onClose} aria-label="Close"><X size={20} /></button>
    <div className="detail-body">
      <header className="detail-hero">
        {backdrop_path && <img className="detail-art" src={image(backdrop_path, 'w1280')} alt="" />}
        <h1><TitleArtwork item={item} /></h1>
        <p className="detail-genres">{genres?.map(g => g.name).join(' · ')}</p>
        <div className="detail-actions">
          {imdbId && <button className="pill primary" onClick={() => {
            if (playing) player.current?.scrollIntoView({ block: 'center' });
            else setPlaying(true);
          }}><Play size={14} fill="currentColor" /> Play</button>}
          <button className="bell" aria-pressed={saved(item)} aria-label="My List" title="My List" onClick={() => toggleSaved(item)}>
            {saved(item) ? <Check size={19} /> : <Plus size={19} />}
          </button>
          {onToggleWatched ? <button className="bell" aria-pressed={isWatched} title={isWatched ? 'Watched' : 'Mark as watched'}
            aria-label="Mark as watched" onClick={() => onToggleWatched(mediaType, mediaId)}>
            <CircleCheck size={19} />
          </button> : <SignInButton mode="modal">
            <button className="bell" title="Sign in to track watched" aria-label="Sign in to track watched"><CircleCheck size={19} /></button>
          </SignInButton>}
        </div>
        <div className="detail-meta">
          <span>{releaseDate?.slice(0, 4)}</span>
          {vote_average > 0 && <span className="score"><Star size={13} fill="currentColor" />{vote_average.toFixed(1)}</span>}
          {runtime > 0 && <span>{formatRuntime(runtime)}</span>}
          {details.number_of_seasons > 1 && <span>{details.number_of_seasons} seasons</span>}
        </div>
        {creator && <p className="creator">{mediaType === 'movie' ? 'Directed' : 'Created'} by {creator}</p>}
        <p className="synopsis">{details.overview}</p>
      </header>

      {playing && <section ref={player} className="player">
        {imdbId ? <>
          <div className="player-controls">
            <select aria-label="Server" value={selectedServer} onChange={e => setSelectedServer(e.target.value)}>
              {servers.map(server => <option key={server.id} value={server.id}>{server.name}</option>)}
            </select>
            {mediaType === 'tv' && !['vidsrc_pro', 'vidsrc_xyz', 'imdb_su'].includes(selectedServer) && <>
              <select aria-label="Season" value={selectedSeason} onChange={e => {
                setSelectedSeason(Number(e.target.value));
                setSelectedEpisode(1);
              }}>
                {seasonsList.map(s => <option key={s.id} value={s.season_number}>{s.name}</option>)}
              </select>
              <select aria-label="Episode" value={selectedEpisode} onChange={e => setSelectedEpisode(Number(e.target.value))}>
                {Array.from({ length: season?.episode_count || 0 }, (_, i) =>
                  <option key={i} value={i + 1}>Episode {i + 1}</option>)}
              </select>
            </>}
            <button className="bell" aria-label="Close player" onClick={() => setPlaying(false)}><X size={18} /></button>
          </div>
          <iframe src={playerUrl} title={`Player for ${title}`} allowFullScreen referrerPolicy="no-referrer"
            className="w-full aspect-video bg-black rounded-xl" />
        </> : <p>No playable source found for this title.</p>}
      </section>}
      {/* == CAST == */}
      {cast.length > 0 && (
        <section className="pb-10">
          <h2 className="text-xl font-semibold mb-4">Top billed cast</h2>
          <ul className="flex gap-4 overflow-x-auto pb-2 hide-scrollbar">
            {cast.map((person) => (
              <li key={person.credit_id} className="shrink-0 w-24">
                {person.profile_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w185${person.profile_path}`}
                    alt={person.name}
                    className="w-24 h-24 object-cover rounded-lg mb-2"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-lg bg-[#242528] flex items-center justify-center mb-2">
                    <span className="text-2xl font-bold text-[#cccdcf]">
                      {person.name?.charAt(0)}
                    </span>
                  </div>
                )}
                <p className="text-white text-sm font-semibold leading-snug line-clamp-2">{person.name}</p>
                <p className="text-gray-400 text-xs leading-snug line-clamp-2">{person.character}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* == DETAILS == */}
      <section className="pb-10">
        <h2 className="text-xl font-semibold mb-4">Details</h2>
        <dl className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-5 text-base">
          <div>
            <dt className="text-gray-400 text-sm mb-0.5">Status</dt>
            <dd className="text-white">{details.status || 'N/A'}</dd>
          </div>
          <div>
            <dt className="text-gray-400 text-sm mb-0.5">Release date</dt>
            <dd className="text-white">{releaseDate || 'N/A'}</dd>
          </div>
          {mediaType === 'movie' ? (
            <>
              <div>
                <dt className="text-gray-400 text-sm mb-0.5">Budget</dt>
                <dd className="text-white">{formatCurrency(details.budget)}</dd>
              </div>
              <div>
                <dt className="text-gray-400 text-sm mb-0.5">Revenue</dt>
                <dd className="text-white">{formatCurrency(details.revenue)}</dd>
              </div>
            </>
          ) : (
            <>
              <div>
                <dt className="text-gray-400 text-sm mb-0.5">Seasons</dt>
                <dd className="text-white">{details.number_of_seasons ?? 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-gray-400 text-sm mb-0.5">Episodes</dt>
                <dd className="text-white">{details.number_of_episodes ?? 'N/A'}</dd>
              </div>
            </>
          )}
          {details.original_language && (
            <div>
              <dt className="text-gray-400 text-sm mb-0.5">Original language</dt>
              <dd className="text-white capitalize">{details.original_language}</dd>
            </div>
          )}
        </dl>
      </section>


      {details.tagline && <p className="italic text-white/70 mb-6">{details.tagline}</p>}
      {details.homepage && <a className="underline" href={details.homepage} target="_blank" rel="noopener noreferrer">
        Visit homepage
      </a>}
    </div>
  </article>;
}

import { useState } from 'react';
import { Bookmark, Check, Star } from 'lucide-react';
import { useLibrary } from '../hooks/useLibrary';
import { detailsPath, image, request, title, year } from '../utils/tmdb';

export default function MovieCard({ item, rank }) {
  const { open, isWatched, saved, toggleSaved } = useLibrary();
  const [failed, setFailed] = useState(false);
  const name = title(item);
  const inList = saved(item);
  return (
    <div className="poster" onMouseEnter={() => request(detailsPath(item.media_type, item.id)).catch(() => {})}>
      {rank && <span className="rank">{rank}</span>}
      <button className="poster-link" aria-label={name} onClick={() => open(item)}>
        {item.poster_path && !failed
          ? <img src={image(item.poster_path)} alt="" loading="lazy" onError={() => setFailed(true)} />
          : <span className="poster-fallback">{name}</span>}
        <span className="poster-meta">
          <strong>{name}</strong>
          <small>{year(item)} <Star size={10} fill="currentColor" /> {item.vote_average?.toFixed(1)}</small>
        </span>
      </button>
      {isWatched(item.media_type, item.id) && <span className="watched" title="Watched"><Check size={15} /></span>}
      <button className="save" aria-pressed={inList} aria-label={inList ? `Remove ${name} from My List` : `Save ${name} to My List`}
        onClick={() => toggleSaved(item)}>
        <Bookmark size={16} fill={inList ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
}

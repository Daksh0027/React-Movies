import { useEffect, useRef, useState } from 'react';
import { Check, Play, Plus, Star } from 'lucide-react';
import TitleArtwork from './TitleArtwork';
import { useLibrary } from '../hooks/useLibrary';
import { image, mediaKey, title, year } from '../utils/tmdb';
import Spinner from './Spinner';

export default function Hero({ items, error, retry }) {
  const { open, saved, toggleSaved } = useLibrary();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef(null);
  const count = items.length;
  const item = items[index];

  useEffect(() => {
    if (paused || count < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setIndex((index + 1) % count), 10000);
    return () => clearTimeout(timer);
  }, [index, count, paused]);

  if (!item) return <section className="feature">
    {error ? <button className="pill" onClick={retry}>Retry featured titles</button> : <Spinner />}
  </section>;

  const backdrop = image(item.backdrop_path, 'w1280');
  const next = Array.from({ length: Math.min(3, count - 1) }, (_, i) => (index + i + 1) % count);
  return (
    <section className="feature" aria-label="Featured titles" aria-roledescription="carousel"
      onFocus={() => setPaused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
      onTouchStart={event => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={event => {
        const delta = touchStart.current - event.changedTouches[0].clientX;
        if (Math.abs(delta) > 60) setIndex((index + Math.sign(delta) + count) % count);
      }}>
      <div className="ambient" style={{ backgroundImage: `url(${backdrop})` }} />
      <div className="feature-art" key={mediaKey(item)}>
        <img src={backdrop} alt="" fetchPriority="high" />
      </div>
      <div className="feature-info" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <h1 key={item.id}><TitleArtwork item={item} /></h1>
        <div className="feature-score">
          <span className="stars" aria-hidden="true">
            {[1, 2, 3, 4, 5].map(n => <Star key={n} size={14} fill={n <= Math.round(item.vote_average / 2) ? 'currentColor' : 'none'} />)}
          </span>
          {Math.round(item.vote_average * 10)}% <span className="dot">·</span> {year(item)}
        </div>
        <p>{item.overview}</p>
        <div className="feature-actions">
          <button className="pill primary" onClick={() => open(item, true)}>
            <Play size={14} fill="currentColor" />Play {item.media_type === 'movie' ? 'Movie' : 'Show'}
          </button>
          <button className="pill" aria-pressed={saved(item)} onClick={() => toggleSaved(item)}>
            {saved(item) ? <Check size={16} /> : <Plus size={15} />} My List
          </button>
        </div>
      </div>
      <div className="feature-dots">
        {items.map((entry, i) => <button key={mediaKey(entry)} aria-label={`Feature ${title(entry)}`}
          aria-current={i === index} onClick={() => setIndex(i)} />)}
      </div>
      <div className="previews">
        {next.map(i => <button aria-label={`Preview ${title(items[i])}`} key={mediaKey(items[i])} onClick={() => setIndex(i)}>
          <img className="preview-art" src={image(items[i].backdrop_path, 'w500')} alt="" />
          <div className="preview-title"><TitleArtwork item={items[i]} /></div>
          {i === next[0] && <span key={index} className="progress" style={{ animationPlayState: paused ? 'paused' : 'running' }} />}
        </button>)}
      </div>
    </section>
  );
}

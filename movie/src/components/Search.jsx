import { useEffect, useState } from 'react';
import { Bell, Search as Magnifier, X } from 'lucide-react';
import { useLibrary } from '../hooks/useLibrary';
import { useMedia } from '../hooks/useResource';
import { image, mediaKey, searchPath, title, year } from '../utils/tmdb';
import { getTrendingMovies } from '../appwrite';
import { useUser } from '@clerk/clerk-react';

export default function Search({ query, section }) {
  const { browse, open } = useLibrary();
  const { user } = useUser();
  const [value, setValue] = useState(query);
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [term, setTerm] = useState('');
  const { data, error } = useMedia(term ? searchPath(term) : null);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(value.trim()), 300);
    return () => clearTimeout(timer);
  }, [value]);

  useEffect(() => {
    if (!focused || !user?.id) return;
    let active = true;
    getTrendingMovies(user.id).then(items => { if (active) setSuggestions(items); });
    return () => { active = false; };
  }, [user?.id, focused]);

  function submit(q) {
    setFocused(false);
    document.getElementById('search').blur();
    browse('search', q.trim() ? { query: q.trim() } : {});
  }

  return <header className={`topbar ${section === 'search' ? 'searching' : ''}`}>
    <form role="search" className="search-form"
      onSubmit={e => { e.preventDefault(); submit(value); }}
      onFocus={() => setFocused(true)}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
      onKeyDown={e => { if (e.key === 'Escape') e.target.blur(); }}>
      <button aria-label="Submit search"><Magnifier size={16} /></button>
      <input aria-label="Search movies and shows" autoComplete="off" id="search" autoFocus={section === 'search' && !query}
        placeholder="Search movies, shows…" value={value} onChange={e => setValue(e.target.value)} />
      {value && <button type="button" aria-label="Clear search" onClick={() => {
        setValue('');
        document.getElementById('search').focus();
      }}><X size={16} /></button>}
      {focused && (value.trim() || suggestions.length > 0) && (
        <div className="suggestions">
          {value.trim() ? <>
            {term === value.trim() && data?.items.slice(0, 5).map(item => (
              <button key={mediaKey(item)} type="button" onClick={() => { setFocused(false); open(item); }}>
                {item.poster_path && <img src={image(item.poster_path, 'w92')} alt="" />}
                <strong>{title(item)}</strong><small>{year(item)}</small>
              </button>
            ))}
            {error && <p>Search unavailable</p>}
            <button>Search for “{value.trim()}”</button>
          </> : <>
            <p>Suggested searches</p>
            {suggestions.map(item => <button key={item.$id} type="button"
              onClick={() => submit(item.searchTerm)}>{item.searchTerm}</button>)}
          </>}
        </div>
      )}
    </form>
    <button className="bell" title="Coming soon" aria-label="Coming soon" onClick={() => browse('upcoming')}>
      <Bell size={19} />
    </button>
  </header>;
}

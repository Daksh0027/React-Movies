import { useEffect, useState } from 'react';
import { UserButton, SignInButton, SignUpButton, useUser } from '@clerk/clerk-react';
import { Bookmark, CircleCheck, Compass, Ellipsis, Film, House, PanelLeftOpen, PanelLeftClose, Search, Sparkles, Tv, UserRound } from 'lucide-react';
import { useLibrary } from '../hooks/useLibrary';

const links = [
  ['home', House, 'Home'],
  ['search', Search, 'Search'],
  ['discover', Compass, 'Discover'],
  ['movies', Film, 'Movies'],
  ['shows', Tv, 'TV Shows'],
  ['anime', Sparkles, 'Anime'],
];

export default function Navbar({ section, watchedCount }) {
  const { browse } = useLibrary();
  const { isSignedIn } = useUser();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const close = e => { if (e.key === 'Escape') setExpanded(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [expanded]);

  function go(id) {
    setExpanded(false);
    if (section === 'search' && id === 'search') {
      window.scrollTo(0, 0);
      document.getElementById('search').focus();
    } else browse(id);
  }

  function link(entry) {
    const [id, Icon, label] = entry;
    const active = section === id;
    return <button key={id} className={`nav-link nav-${id}`} aria-current={active ? 'page' : undefined}
      aria-label={label} onClick={() => go(id)}>
      <Icon size={20} fill={active && id === 'home' ? 'currentColor' : 'none'} />
      <span>{label}</span>
    </button>;
  }

  return <>
    {expanded && <button className="scrim" aria-label="Close menu" onClick={() => setExpanded(false)} />}
    <aside className={`rail ${expanded ? 'expanded' : ''}`}>
      <button className="brand" aria-label="ReSpectro home" onClick={() => go('home')}>
        <img src="/respectro.svg" width="36" height="36" alt="" /><span>ReSpectro</span>
      </button>
      <nav aria-label="Main navigation">{links.map(link)}</nav>
      <div className="rail-bottom">
        {link(['list', Bookmark, 'My List'])}
        {isSignedIn && link(['watched', CircleCheck, `Watched (${watchedCount})`])}
        <button className="nav-link expand" aria-expanded={expanded}
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'} onClick={() => setExpanded(!expanded)}>
          {expanded ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
          <span>{expanded ? 'Collapse' : 'Expand'}</span>
        </button>
        {isSignedIn ? <div className="profile"><UserButton /></div> : <>
          <SignInButton mode="modal">
            <button className="nav-link account" aria-label="Sign in">
              <UserRound size={19} /><span>Sign in</span>
            </button>
          </SignInButton>
          {expanded && <SignUpButton mode="modal"><button className="signup">Sign up</button></SignUpButton>}
        </>}
      </div>
    </aside>
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {links.filter(([id]) => ['home', 'search', 'movies', 'shows'].includes(id)).map(link)}
      <button className="nav-link" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
        <Ellipsis size={21} /><span>More</span>
      </button>
    </nav>
  </>;
}

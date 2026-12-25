// Only offer sources that can address the requested title or episode.
export function playerSources({ mediaType, mediaId, imdbId, season, episode }) {
  const tv = mediaType === 'tv';
  const sources = [
    {
      name: 'VidLink.pro',
      url: `https://vidlink.pro/${mediaType}/${mediaId}${tv ? `/${season}/${episode}` : ''}`,
    },
    imdbId && {
      name: 'VidSrc.me',
      url: `https://vidsrc.me/embed/${mediaType}/${imdbId}${tv ? `/${season}-${episode}` : ''}`,
    },
    {
      name: 'SmashyStream',
      url: `https://embed.smashystream.com/playere.php?tmdb=${mediaId}${tv ? `&season=${season}&episode=${episode}` : ''}`,
    },
    !tv && imdbId && { name: '2embed.cc', url: `https://www.2embed.cc/embed/${imdbId}` },
    !tv && imdbId && { name: 'imdb.su', url: `https://imdb.su/title/${imdbId}/` },
  ];
  return sources.filter(Boolean);
}

export const initialPlayback = { index: 0, attempt: 0, tried: 0, retrying: false, phase: 'checking' };

export function playbackReducer(state, action) {
  // A late load, timeout or player message must never affect a newer frame.
  if (action.attempt !== undefined && action.attempt !== state.attempt) return state;
  const fresh = { ...initialPlayback, index: state.index, attempt: state.attempt + 1 };
  switch (action.type) {
    case 'select':
      return { ...fresh, index: action.index };
    case 'retry':
      return fresh;
    case 'reachable':
      return state.phase === 'checking' ? { ...state, phase: 'loading' } : state;
    case 'loaded':
      return state.phase === 'loading' ? { ...state, phase: 'ready' } : state;
    case 'failed':
      if (state.phase === 'waiting' || state.phase === 'exhausted') return state;
      if (action.offline) return { ...state, phase: 'offline' };
      if (!state.retrying) return { ...state, phase: 'waiting' };
      if (state.tried + 1 >= action.count) return { ...state, phase: 'exhausted' };
      return { ...fresh, index: (state.index + 1) % action.count, tried: state.tried + 1 };
    case 'resume':
      if (state.phase === 'offline') return { ...state, phase: 'checking', attempt: fresh.attempt };
      if (state.phase !== 'waiting') return state;
      return { ...fresh, tried: state.tried, retrying: true };
    default:
      return state;
  }
}

// Cross-origin frames can fire load even for a failed navigation. Check the
// network separately. An opaque HEAD response does not prove video availability.
export async function checkConnection(url, signal) {
  const response = await fetch(url, {
    method: 'HEAD', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer',
    cache: 'no-store', signal,
  });
  return response.type === 'opaque' || response.ok;
}

export function isPlayerError(event, frame, url) {
  if (!frame || event.source !== frame || event.origin !== new URL(url).origin) return false;
  let message = event.data;
  if (typeof message === 'string') {
    try { message = JSON.parse(message); } catch { return false; }
  }
  return message?.type === 'PLAYER_ERROR' ||
    (message?.type === 'PLAYER_EVENT' && message.data?.event === 'error');
}

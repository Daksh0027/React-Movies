import { useEffect, useReducer, useRef, useState } from 'react';
import { LoaderCircle, RotateCw, SkipForward, X } from 'lucide-react';
import {
  checkConnection, initialPlayback, isPlayerError, playbackReducer, playerSources,
} from '../utils/playback';

const CONNECT_TIMEOUT = 6000;
const FRAME_TIMEOUT = 15000;
const RETRY_DELAY = 1200;

export default function Player({ mediaType, mediaId, imdbId, title, seasons, onClose }) {
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [state, dispatch] = useReducer(playbackReducer, initialPlayback);
  const frame = useRef(null);
  const sources = playerSources({ mediaType, mediaId, imdbId, season, episode });
  const { index, attempt, phase, retrying, tried } = state;
  const { name, url } = sources[index];
  const count = sources.length;
  const currentSeason = seasons.find(s => s.season_number === season);
  const showFrame = phase === 'loading' || phase === 'ready';

  useEffect(() => {
    const fail = () => dispatch({ type: 'failed', attempt, count, offline: !navigator.onLine });
    const resume = () => dispatch({ type: 'resume', attempt });
    if (phase === 'offline') {
      window.addEventListener('online', resume);
      if (navigator.onLine) resume();
      return () => window.removeEventListener('online', resume);
    }
    if (phase === 'waiting') {
      const timer = setTimeout(resume, RETRY_DELAY);
      return () => clearTimeout(timer);
    }
    if (phase === 'checking') {
      if (!navigator.onLine) {
        fail();
        return;
      }
      const controller = new AbortController();
      const timer = setTimeout(() => {
        controller.abort();
        fail();
      }, CONNECT_TIMEOUT);
      checkConnection(url, controller.signal).then(reachable => {
        if (controller.signal.aborted) return;
        if (reachable) dispatch({ type: 'reachable', attempt });
        else fail();
      }).catch(() => { if (!controller.signal.aborted) fail(); });
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }
    if (phase === 'loading') {
      const timer = setTimeout(fail, FRAME_TIMEOUT);
      return () => clearTimeout(timer);
    }
  }, [phase, url, count, attempt]);

  useEffect(() => {
    if (!showFrame) return;
    const receive = event => {
      if (isPlayerError(event, frame.current?.contentWindow, url)) {
        dispatch({ type: 'failed', attempt, count, offline: !navigator.onLine });
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [showFrame, url, count, attempt]);

  const status = {
    checking: retrying ? `Retrying ${name}…` : `Connecting to ${name}…`,
    loading: `Loading ${name}…`,
    waiting: `${name} didn’t respond. Retrying shortly…`,
    offline: 'You’re offline. Retrying when you reconnect.',
    exhausted: 'No server responded. Try again in a moment.',
  };
  const select = index => dispatch({ type: 'select', index });
  const retry = () => dispatch({ type: 'retry' });

  return <>
    <div className="player-controls">
      <select aria-label="Server" value={index} onChange={event => select(Number(event.target.value))}>
        {sources.map((source, i) => <option key={source.name} value={i}>{source.name}</option>)}
      </select>
      {mediaType === 'tv' && seasons.length > 0 && <>
        <select aria-label="Season" value={season} onChange={event => {
          setSeason(Number(event.target.value));
          setEpisode(1);
          retry();
        }}>
          {seasons.map(s => <option key={s.id} value={s.season_number}>{s.name}</option>)}
        </select>
        <select aria-label="Episode" value={episode} onChange={event => {
          setEpisode(Number(event.target.value));
          retry();
        }}>
          {Array.from({ length: currentSeason?.episode_count || 0 }, (_, i) =>
            <option key={i} value={i + 1}>Episode {i + 1}</option>)}
        </select>
      </>}
      <button className="bell" aria-label="Close player" onClick={onClose}><X size={18} /></button>
    </div>
    <div className="player-screen">
      {showFrame && <iframe key={attempt} ref={frame} src={url} title={`Player for ${title}`}
        allowFullScreen referrerPolicy="no-referrer"
        onLoad={() => dispatch({ type: 'loaded', attempt })}
        onError={() => dispatch({ type: 'failed', attempt, count, offline: !navigator.onLine })} />}
      {phase !== 'ready' && <div className="player-status" role="status">
        {!['offline', 'exhausted'].includes(phase) && <LoaderCircle className="animate-spin" />}
        {status[phase]}
        {phase === 'exhausted' && <button className="pill primary" onClick={() => select(0)}>Try all again</button>}
      </div>}
    </div>
    <div className="player-recovery">
      <span aria-live="polite">{tried > 0 && phase !== 'exhausted' ? `Switched to ${name}` : 'Playback issues?'}</span>
      <button onClick={retry}><RotateCw size={15} /> Retry</button>
      <button onClick={() => select((index + 1) % count)}><SkipForward size={15} /> Next server</button>
    </div>
  </>;
}

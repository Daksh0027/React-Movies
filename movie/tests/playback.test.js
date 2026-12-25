import assert from 'node:assert/strict';
import test from 'node:test';
import { initialPlayback, isPlayerError, playbackReducer, playerSources } from '../src/utils/playback.js';

const movie = { mediaType: 'movie', mediaId: 654, imdbId: 'tt1234567' };
const tv = { ...movie, mediaType: 'tv', season: 3, episode: 7 };

test('only show compatible sources and keep the TV episode across switches', () => {
  assert.deepEqual(playerSources(movie).map(source => source.url), [
    'https://vidlink.pro/movie/654',
    'https://vidsrc.me/embed/movie/tt1234567',
    'https://embed.smashystream.com/playere.php?tmdb=654',
    'https://www.2embed.cc/embed/tt1234567',
    'https://imdb.su/title/tt1234567/',
    'https://bingeapi.st/embed/movie/654?autoplay=0',
    'https://cinesrc.st/embed/movie/654?autoplay=false',
    'https://player.embedheaven.st/movie/654',
    'https://autoembed.me/movie/tmdb/654?autoplay=0',
    'https://embed.vidsrc.pk/movies/654',
  ]);
  assert.deepEqual(playerSources(tv).map(source => source.url), [
    'https://vidlink.pro/tv/654/3/7',
    'https://vidsrc.me/embed/tv/tt1234567/3-7',
    'https://embed.smashystream.com/playere.php?tmdb=654&season=3&episode=7',
    'https://bingeapi.st/embed/tv/654/3/7?autoplay=0&episodes=0&next=0&autonext=0',
    'https://cinesrc.st/embed/tv/654?autoplay=false&s=3&e=7&autonext=false',
    'https://player.embedheaven.st/tv/654/3/7?episodeSelector=0&nextEpisode=0',
    'https://autoembed.me/tv/tmdb/654-3-7?autoplay=0',
    'https://embed.vidsrc.pk/tv/654/3/7',
  ]);
  for (const item of [tv, movie]) {
    const sources = playerSources({ ...item, imdbId: null });
    assert.equal(sources.length, 7);
    for (const source of sources) assert.ok(source.url.includes('654'));
  }
});

test('failover reaches every provider once before exhaustion', () => {
  for (const item of [movie, tv, { ...tv, imdbId: null }]) {
    const sources = playerSources(item);
    const count = sources.length;
    let state = initialPlayback;
    const visited = new Set();
    for (const source of sources) {
      assert.equal(sources[state.index], source);
      visited.add(source.name);
      state = playbackReducer(state, { type: 'failed', count });
      state = playbackReducer(state, { type: 'resume' });
      state = playbackReducer(state, { type: 'failed', count });
    }
    assert.equal(visited.size, count);
    assert.equal(state.phase, 'exhausted');
  }
});

test('recognize only the active provider’s error format', () => {
  const frame = {};
  const check = (name, data) => {
    const { url } = playerSources(tv).find(source => source.name === name);
    return isPlayerError({ source: frame, origin: new URL(url).origin, data }, frame, url);
  };
  const binge = { source: 'bingeapi_player', event: 'error', info: 'Unavailable' };
  const cine = { type: 'cinesrc:error', error: 'Unavailable' };
  assert.equal(check('BingeAPI', binge), true);
  assert.equal(check('BingeAPI', { ...binge, event: 'serverchange' }), false);
  assert.equal(check('BingeAPI', { ...binge, source: 'other' }), false);
  assert.equal(check('CineSrc', JSON.stringify(cine)), true);
  assert.equal(check('CineSrc', { type: 'cinesrc:ready' }), false);
  assert.equal(check('CineSrc', binge), false);
  assert.equal(check('BingeAPI', cine), false);
});

test('one retry per server, then stop after one pass even if starting midway', () => {
  let state = initialPlayback;
  const send = (type, data = {}) => {
    state = playbackReducer(state, { type, count: 3, ...data });
  };
  send('select', { index: 1 });
  for (const index of [1, 2, 0]) {
    assert.equal(state.index, index);
    assert.equal(state.phase, 'checking');
    send('failed');
    assert.equal(state.phase, 'waiting');
    send('resume');
    assert.equal(state.index, index);
    assert.equal(state.retrying, true);
    send('reachable');
    send('failed');
  }
  assert.equal(state.phase, 'exhausted');
  send('resume');
  assert.equal(state.phase, 'exhausted');
  send('retry');
  assert.equal(state.phase, 'checking');
  assert.equal(state.tried, 0);
  assert.equal(state.retrying, false);
});

test('new selections and episode changes discard stale timers, loads and errors', () => {
  const waiting = playbackReducer(initialPlayback, { type: 'failed', count: 3 });
  const next = playbackReducer(waiting, { type: 'select', index: 2 });
  const changed = playbackReducer(next, { type: 'retry' });
  assert.equal(changed.index, 2);
  for (const type of ['resume', 'reachable', 'loaded', 'failed']) {
    assert.equal(playbackReducer(changed, { type, attempt: next.attempt }), changed);
  }
  const loading = playbackReducer(changed, { type: 'reachable' });
  const ready = playbackReducer(loading, { type: 'loaded' });
  assert.equal(ready.phase, 'ready');
  assert.equal(playbackReducer(ready, { type: 'failed' }).phase, 'waiting');
});

test('going offline pauses the current attempt without consuming any servers', () => {
  const offline = playbackReducer(initialPlayback, { type: 'failed', offline: true });
  assert.equal(offline.phase, 'offline');
  const online = playbackReducer(offline, { type: 'resume' });
  assert.deepEqual(online, { ...initialPlayback, attempt: 1 });
});

test('only accept explicit errors from the current iframe and origin', () => {
  const frame = {};
  const url = 'https://player.example/title';
  const event = { source: frame, origin: 'https://player.example', data: { type: 'PLAYER_ERROR' } };
  const check = data => isPlayerError({ ...event, ...data }, frame, url);
  assert.equal(check({}), true);
  assert.equal(check({ data: JSON.stringify({ type: 'PLAYER_EVENT', data: { event: 'error' } }) }), true);
  assert.equal(check({ origin: 'https://other.example' }), false);
  assert.equal(check({ source: {} }), false);
  assert.equal(check({ data: 'not JSON' }), false);
  assert.equal(check({ data: { type: 'PLAYER_EVENT', data: { event: 'pause' } } }), false);
});

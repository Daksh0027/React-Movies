import assert from 'node:assert/strict';
import test from 'node:test';
import { initialPlayback, isPlayerError, playbackReducer, playerSources } from '../src/utils/playback.js';

const movie = { mediaType: 'movie', mediaId: 654, imdbId: 'tt1234567' };
const tv = { ...movie, mediaType: 'tv', season: 3, episode: 7 };

test('only show compatible sources and keep the TV episode across switches', () => {
  assert.equal(playerSources(movie).length, 5);
  assert.deepEqual(playerSources(tv).map(source => source.url), [
    'https://vidlink.pro/tv/654/3/7',
    'https://vidsrc.me/embed/tv/tt1234567/3-7',
    'https://embed.smashystream.com/playere.php?tmdb=654&season=3&episode=7',
  ]);
  for (const item of [tv, movie]) {
    const sources = playerSources({ ...item, imdbId: null });
    assert.equal(sources.length, 2);
    for (const source of sources) assert.ok(source.url.includes('654'));
  }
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

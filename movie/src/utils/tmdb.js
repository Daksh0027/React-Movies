import axios from 'axios';
import { dataCache } from './cache';

const apiKey = import.meta.env.VITE_TMDB_API_KEY;
export const detailsPath = (type, id) => `${type}/${id}?append_to_response=credits,external_ids`;
export const image = (path, size = 'w342') => path && `https://image.tmdb.org/t/p/${size}${path}`;
export const title = item => item.title || item.name;
export const year = item => (item.release_date || item.first_air_date)?.slice(0, 4);
export const mediaKey = item => `${item.media_type}-${item.id}`;

const pending = new Map();

export function request(path) {
  const cached = dataCache.get(path);
  if (cached) return Promise.resolve(cached);
  if (!pending.has(path)) {
    const response = axios.get(`https://api.themoviedb.org/3/${path}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: 15000,
    }).then(({ data }) => {
      dataCache.set(path, data);
      return data;
    }).finally(() => pending.delete(path));
    pending.set(path, response);
  }
  return pending.get(path);
}

export const collections = {
  trending: { label: 'Trending', path: 'trending/all/day' },
  movies: { label: 'Popular movies', path: 'movie/popular', type: 'movie' },
  shows: { label: 'Popular shows', path: 'tv/popular', type: 'tv' },
  cinemas: { label: 'In cinemas', path: 'movie/now_playing', type: 'movie' },
  bestTV: { label: 'Top rated shows', path: 'tv/top_rated', type: 'tv' },
  bestMovies: { label: 'Top rated movies', path: 'movie/top_rated', type: 'movie' },
  upcoming: { label: 'Coming soon', path: 'movie/upcoming', type: 'movie' },
  anime: { label: 'Anime', path: 'discover/tv?with_genres=16&with_original_language=ja', type: 'tv' },
};

export function mediaPage(path, page = 1) {
  if (path.startsWith('discover/all?')) {
    return Promise.all(['movie', 'tv'].map(type =>
      mediaPage(path.replace('discover/all?', `discover/${type}?`), page)
    )).then(results => ({
      items: results.flatMap(result => result.items).sort((a, b) => b.popularity - a.popularity),
      pages: Math.max(...results.map(result => result.pages)),
    }));
  }
  const type = path.split('?')[0].split('/').includes('tv') ? 'tv' : 'movie';
  return request(path + (path.includes('?') ? '&' : '?') + 'page=' + page).then(data => ({
    items: data.results.filter(item => item.media_type !== 'person')
      .map(item => ({ ...item, media_type: item.media_type || type })),
    pages: Math.min(data.total_pages, 500),
  }));
}

export function discoverPath(type, genre, provider) {
  const params = new URLSearchParams({ sort_by: 'popularity.desc' });
  if (genre) params.set('with_genres', genre);
  if (provider) {
    params.set('with_watch_providers', provider);
    params.set('watch_region', 'US');
  }
  return `discover/${type}?${params}`;
}

export const searchPath = (query, type) =>
  `search/${type || 'multi'}?query=${encodeURIComponent(query)}`;

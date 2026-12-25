import { useEffect, useState } from 'react';
import { mediaPage, request } from '../utils/tmdb';

export default function useResource(path, load = request) {
  const [result, setResult] = useState({});
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (!path) return;
    let active = true;
    load(path).then(data => {
      if (active) setResult({ path, data });
    }).catch(() => {
      if (active) setResult({ path, error: true });
    });
    return () => { active = false; };
  }, [path, load, attempt]);

  return {
    ...(path && result.path === path ? result : {}),
    retry: () => { setResult({}); retry(n => n + 1); },
  };
}

export const useMedia = path => useResource(path, mediaPage);

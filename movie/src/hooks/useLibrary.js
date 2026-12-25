import { createContext, useContext, useState } from 'react';
import { mediaKey } from '../utils/tmdb';

export const LibraryContext = createContext(null);
export const useLibrary = () => useContext(LibraryContext);

function readList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function useMyList(userId) {
  const key = 'respectro:list:' + (userId || 'guest');
  const [library, setLibrary] = useState(() => ({ key, items: readList(key) }));
  const [storageError, setStorageError] = useState(false);
  if (key !== library.key) setLibrary({ key, items: readList(key) });

  const saved = item => library.items.some(entry => mediaKey(entry) === mediaKey(item));
  function toggleSaved(item) {
    const items = saved(item)
      ? library.items.filter(entry => mediaKey(entry) !== mediaKey(item))
      : [item, ...library.items];
    setLibrary({ key, items });
    try {
      localStorage.setItem(key, JSON.stringify(items));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }
  return { saved, toggleSaved, items: library.items, storageError };
}

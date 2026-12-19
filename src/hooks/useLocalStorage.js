import { useState, useEffect } from 'react';
import { loadFromStorage, saveToStorage } from '../utils/storage';

export function useLocalStorage(initialValue) {
  const [state, setState] = useState(() => loadFromStorage(initialValue));

  useEffect(() => {
    saveToStorage(state);
  }, [state]);

  return [state, setState];
}

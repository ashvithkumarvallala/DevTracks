import { STORAGE_KEY } from './constants';

export function loadFromStorage(fallback) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch (error) {
    console.error('Failed to load DevTrack data from LocalStorage:', error);
    return fallback;
  }
}

export function saveToStorage(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error('Failed to save DevTrack data to LocalStorage:', error);
    return false;
  }
}

export function clearStorage() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Failed to clear DevTrack data from LocalStorage:', error);
    return false;
  }
}

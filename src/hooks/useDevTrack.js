import { useContext } from 'react';
import { DevTrackContext } from '../context/DevTrackContext';

export function useDevTrack() {
  const context = useContext(DevTrackContext);
  if (!context) {
    throw new Error('useDevTrack must be used within a DevTrackProvider');
  }
  return context;
}

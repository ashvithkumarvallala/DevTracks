import { createContext, useMemo, useState } from 'react';

export const SearchContext = createContext(null);

// The header search text lives in its own small context. It used to be part of the main
// DevTrack context, so every keystroke re-rendered every component that reads app data
// (including the dashboard charts). Now only the components that use the search text update.
// Mounted inside ProtectedRoute (keyed by user id), so it is empty for every new account.
export function SearchProvider({ children }) {
  const [searchQuery, setSearchQuery] = useState('');
  const value = useMemo(() => ({ searchQuery, setSearchQuery }), [searchQuery]);
  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

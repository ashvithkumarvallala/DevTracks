import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Menu,
  User,
  Sun,
  Moon,
  X,
  BookOpen,
  CheckSquare,
  Target,
  ArrowUpRight,
  LogOut,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import { useAuth } from '../hooks/useAuth';
import { useSearch } from '../hooks/useSearch';
import NotificationCenter from './NotificationCenter';
import './Header.css';

export default function Header({ onOpenMenu, title, subtitle }) {
  const { data, categories, toggleTheme, flushWrites } = useDevTrack();
  const { searchQuery, setSearchQuery } = useSearch();
  const { user, signOut } = useAuth();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const searchRef = useRef(null);
  const navigate = useNavigate();

  const isDark = data.preferences?.theme === 'dark';

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const topicMatches = data.topics
      .filter((topic) => {
        const category = categories.find((c) => c.id === topic.categoryId);
        return (
          topic.title.toLowerCase().includes(q) ||
          category?.name.toLowerCase().includes(q)
        );
      })
      .slice(0, 4)
      .map((topic) => ({
        id: `topic-${topic.id}`,
        title: topic.title,
        meta: topic.completed ? 'Completed topic' : 'In progress topic',
        type: 'Topic',
        path: '/learning',
        Icon: BookOpen,
      }));

    const taskMatches = data.tasks
      .filter(
        (task) =>
          task.title.toLowerCase().includes(q) ||
          task.category.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((task) => ({
        id: `task-${task.id}`,
        title: task.title,
        meta: `${task.category} · ${task.completed ? 'Done' : 'Pending'}`,
        type: 'Task',
        path: '/tasks',
        Icon: CheckSquare,
      }));

    const goalMatches = data.goals
      .filter((goal) => goal.title.toLowerCase().includes(q))
      .slice(0, 2)
      .map((goal) => ({
        id: `goal-${goal.id}`,
        title: goal.title,
        meta: `${goal.timeframe} · ${goal.current}/${goal.target} ${goal.unit}`,
        type: 'Goal',
        path: '/goals',
        Icon: Target,
      }));

    return [...topicMatches, ...taskMatches, ...goalMatches].slice(0, 6);
  }, [searchQuery, data.topics, data.tasks, data.goals, categories]);

  const handleSelectResult = (path) => {
    setIsSearchOpen(false);
    navigate(path);
  };

  // On success the session ends and ProtectedRoute sends the user to /login.
  const handleLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    await flushWrites(); // finish saving before the session ends
    const result = await signOut();
    setIsSigningOut(false);
    if (!result.ok) {
      window.alert(`Could not log out. ${result.error}`);
    }
  };

  return (
    <header className="header">
      <div className="header__left">
        <button
          type="button"
          className="header__menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="header__title-group">
          <h1 className="header__title">
            {title || `Welcome, ${data.profile.name}`}
          </h1>
          <p className="header__subtitle">
            {subtitle || 'Your personal dashboard overview'}
          </p>
        </div>
      </div>

      <div className="header__right">
        <div className="header__search-wrap" ref={searchRef}>
          <div className="header__search">
            <Search size={17} className="header__search-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setIsSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              placeholder="Search topics, tasks, goals..."
              aria-label="Search topics, tasks, and goals"
            />
            {searchQuery && (
              <button
                type="button"
                className="header__search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {isSearchOpen && searchQuery.trim() && (
            <div className="header__search-dropdown" role="listbox">
              {searchResults.length > 0 ? (
                searchResults.map((result) => (
                  <button
                    key={result.id}
                    type="button"
                    className="header__search-item"
                    onClick={() => handleSelectResult(result.path)}
                  >
                    <span className="header__search-item-icon">
                      <result.Icon size={15} />
                    </span>
                    <span className="header__search-item-body">
                      <span className="header__search-item-title">
                        {result.title}
                      </span>
                      <span className="header__search-item-meta">
                        {result.meta}
                      </span>
                    </span>
                    <span className="header__search-item-type">{result.type}</span>
                    <ArrowUpRight size={14} className="header__search-item-arrow" />
                  </button>
                ))
              ) : (
                <p className="header__search-empty">
                  No results for &ldquo;{searchQuery}&rdquo;
                </p>
              )}
            </div>
          )}
        </div>

        <NotificationCenter />

        <button
          type="button"
          className="header__icon-btn"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <button
          type="button"
          className="header__profile-btn"
          onClick={() => navigate('/settings')}
          aria-label="Open profile and settings"
          title={`${data.profile.name} — Settings`}
        >
          <User size={18} strokeWidth={2.2} />
        </button>

        <button
          type="button"
          className="header__icon-btn"
          onClick={handleLogout}
          disabled={isSigningOut}
          aria-label="Log out"
          title={user?.email ? `Log out (${user.email})` : 'Log out'}
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}

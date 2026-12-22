import { Suspense, useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import ErrorBoundary from './ErrorBoundary';
import { useDevTrack } from '../hooks/useDevTrack';
import './Layout.css';

const PAGE_META = {
  '/': {
    subtitle: 'Your personal developer dashboard overview',
  },
  '/learning': {
    title: 'My Learning',
    subtitle: 'Organize tracks, topics, and curriculum progress',
  },
  '/tasks': {
    title: 'Daily Tasks',
    subtitle: 'Plan, prioritize, and check off your coding tasks',
  },
  '/goals': {
    title: 'Learning Goals',
    subtitle: 'Weekly and monthly milestones to stay consistent',
  },
  '/calendar': {
    title: 'Calendar & Schedule',
    subtitle: 'Plan deadlines and review scheduled tasks and goals',
  },
  '/analytics': {
    title: 'Analytics',
    subtitle: 'Visualize learning velocity and category breakdowns',
  },
  '/reports': {
    title: 'Productivity Reports',
    subtitle: 'Daily, weekly, and monthly summaries from your real activity',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Customize profile, theme, notifications, and dashboard',
  },
};

// Shown inside the app shell while a page's code is downloading, so the sidebar and header stay put.
function PageLoading() {
  return (
    <div className="auth-loading" role="status" aria-live="polite" style={{ minHeight: '50vh' }}>
      <span className="auth-spinner" aria-hidden="true" />
      <span>Loading…</span>
    </div>
  );
}

export default function Layout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { data } = useDevTrack();

  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), []);

  // While the mobile navigation drawer is open: Escape closes it, and the page behind it
  // does not scroll.
  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsMobileMenuOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  const meta = PAGE_META[pathname] || PAGE_META['/'];
  const headerTitle = meta.title || `Welcome, ${data.profile.name}`;

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={isMobileMenuOpen}
        onClose={closeMobileMenu}
      />

      <div className="app-main">
        <Header
          onOpenMenu={() => setIsMobileMenuOpen(true)}
          title={headerTitle}
          subtitle={meta.subtitle}
        />

        <main className="app-content">
          {/* Keyed by route so an error on one page does not stick to the next one. */}
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageLoading />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

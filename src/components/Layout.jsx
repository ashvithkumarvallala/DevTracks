import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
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

export default function Layout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { data } = useDevTrack();

  const meta = PAGE_META[pathname] || PAGE_META['/'];
  const headerTitle = meta.title || `Welcome, ${data.profile.name}`;

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      <div className="app-main">
        <Header
          onOpenMenu={() => setIsMobileMenuOpen(true)}
          title={headerTitle}
          subtitle={meta.subtitle}
        />

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

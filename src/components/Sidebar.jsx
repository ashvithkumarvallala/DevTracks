import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  CheckSquare,
  Target,
  CalendarDays,
  BarChart3,
  FileBarChart2,
  Settings,
  X,
  Flame,
  Code2,
} from 'lucide-react';
import { NAV_ITEMS } from '../utils/constants';
import { useDevTrack } from '../hooks/useDevTrack';
import './Sidebar.css';

const ICON_MAP = {
  LayoutDashboard,
  BookOpen,
  CheckSquare,
  Target,
  CalendarDays,
  BarChart3,
  FileBarChart2,
  Settings,
};

export default function Sidebar({ isOpen, onClose }) {
  const { stats } = useDevTrack();

  const getBadge = (path) => {
    if (path === '/tasks' && stats.pendingTasks > 0) {
      return { value: stats.pendingTasks, tone: 'coral' };
    }
    if (path === '/calendar' && stats.overdueTotal > 0) {
      return { value: stats.overdueTotal, tone: 'coral' };
    }
    if (path === '/learning') {
      return { value: `${stats.completedTopics}/${stats.totalTopics}`, tone: 'neutral' };
    }
    return null;
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'sidebar-backdrop--open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
        aria-label="Primary navigation"
      >
        <div className="sidebar__brand">
          <NavLink to="/" className="sidebar__logo" onClick={onClose}>
            <span className="sidebar__logo-mark" aria-hidden="true">
              <Code2 size={20} strokeWidth={2.4} />
            </span>
            <span className="sidebar__logo-text">
              Dev<span>Track</span>
            </span>
          </NavLink>

          <button
            type="button"
            className="sidebar__close"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar__nav">
          <p className="sidebar__section-label">Workspace</p>
          <ul className="sidebar__list">
            {NAV_ITEMS.map((item) => {
              const Icon = ICON_MAP[item.icon] || LayoutDashboard;
              const badge = getBadge(item.path);

              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.path === '/'}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
                    }
                  >
                    <span className="sidebar__link-icon">
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <span className="sidebar__link-label">{item.label}</span>
                    {badge && (
                      <span
                        className={`sidebar__badge sidebar__badge--${badge.tone}`}
                      >
                        {badge.value}
                      </span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__streak-card">
            <div className="sidebar__streak-icon">
              <Flame size={18} />
            </div>
            <div className="sidebar__streak-info">
              <p className="sidebar__streak-title">{stats.streak}-day streak</p>
              <p className="sidebar__streak-subtitle">
                {stats.overallProgress}% curriculum done
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  MoreHorizontal,
  ArrowRight,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import { getRelativeTime } from '../utils/dateHelpers';
import { formatLastActive } from '../utils/streakHelpers';
import ProfileCard from '../components/ProfileCard';
import StatCard from '../components/StatCard';
import TaskCard from '../components/TaskCard';
import UpcomingGoalsPanel from '../components/UpcomingGoalsPanel';
import LearningAreasPanel from '../components/LearningAreasPanel';
import DashboardCustomizer from '../components/DashboardCustomizer';
import './Dashboard.css';

// The chart pulls in Recharts (the largest dependency). Loading it separately lets the rest of
// the dashboard appear first.
const LearningChart = lazy(() => import('../components/LearningChart'));

export default function Dashboard() {
  const {
    data,
    stats,
    dashboardConfig,
    updateDashboardConfig,
    resetDashboardConfig,
    toggleTask,
  } = useDevTrack();
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  const hidden = new Set(dashboardConfig.hiddenWidgets || []);
  const statFlags = dashboardConfig.stats || {};

  const tasksToShow = stats.todaysTasks.length
    ? stats.todaysTasks
    : data.tasks.slice(0, 4);

  const mainWidgets = (dashboardConfig.mainOrder || []).filter((id) => !hidden.has(id));
  const asideWidgets = (dashboardConfig.asideOrder || []).filter((id) => !hidden.has(id));

  const renderMainWidget = (widgetId) => {
    if (widgetId === 'overview') {
      const showProfile = statFlags.profileCard !== false;
      const showCompletedCard = statFlags.completedTopicsCard !== false;
      const showPendingCard = statFlags.pendingTasksCard !== false;
      const showTracks = statFlags.activeTracksStrip !== false;
      const showRightColumn = showCompletedCard || showPendingCard || showTracks;

      if (!showProfile && !showRightColumn) return null;

      return (
        <div
          key="overview"
          className={`dashboard__hero-grid ${
            !showProfile || !showRightColumn ? 'dashboard__hero-grid--single' : ''
          }`}
        >
          {showProfile && (
            <ProfileCard
              name={data.profile.name}
              role={data.profile.role}
              overallProgress={stats.overallProgress}
              totalHours={stats.totalHours}
              completedTopics={stats.completedTopics}
              streak={stats.streak}
              longestStreak={stats.longestStreak}
              lastActive={formatLastActive(stats.lastActiveDate)}
              showHours={statFlags.totalHours !== false}
              showCompletedTopics={statFlags.completedTopicsCount !== false}
              showStreak={statFlags.streakPill !== false}
            />
          )}

          {showRightColumn && (
            <div className="dashboard__stats-column">
              {(showCompletedCard || showPendingCard) && (
                <div
                  className={`dashboard__pastel-grid ${
                    !(showCompletedCard && showPendingCard) ? 'dashboard__pastel-grid--single' : ''
                  }`}
                >
                  {showCompletedCard && (
                    <StatCard
                      title="Completed Topics"
                      value={`${stats.overallProgress}%`}
                      subtitle={`${stats.completedTopics} of ${stats.totalTopics} topics done`}
                      icon={Clock}
                      variant="peach"
                      to="/learning"
                    />
                  )}
                  {showPendingCard && (
                    <StatCard
                      title="Pending Tasks"
                      value={`${stats.pendingTasks}`}
                      subtitle={`${stats.taskCompletionRate}% avg. completed`}
                      icon={CheckCircle2}
                      variant="sky"
                      to="/tasks"
                    />
                  )}
                </div>
              )}

              {showTracks && (
                <div className="tracks-strip">
                  <div className="tracks-strip__info">
                    <p className="tracks-strip__title">Active Learning Tracks</p>
                    <p className="tracks-strip__subtitle">
                      {stats.categoryProgress.length} core tracks connected
                    </p>
                  </div>

                  <div className="tracks-strip__icons">
                    <div className="tracks-strip__badges" aria-label="Learning categories">
                      {stats.categoryProgress.map((cat) => (
                        <Link
                          key={cat.id}
                          to="/learning"
                          className="track-chip"
                          style={{ color: cat.color }}
                          title={`${cat.name}: ${cat.completed}/${cat.total} completed`}
                        >
                          {cat.shortLabel}
                        </Link>
                      ))}
                    </div>

                    <Link
                      to="/learning"
                      className="tracks-strip__more"
                      aria-label="Manage all learning tracks"
                      title="Manage all learning tracks"
                    >
                      <MoreHorizontal size={18} />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    if (widgetId === 'chart') {
      return (
        <Suspense
          key="chart"
          fallback={<section className="chart-card" style={{ minHeight: 380 }} aria-busy="true" aria-label="Loading chart" />}
        >
          <LearningChart activity={data.activity} />
        </Suspense>
      );
    }

    if (widgetId === 'tasks') {
      return (
        <section key="tasks" className="panel-card" aria-label="Today's tasks">
          <div className="panel-card__header">
            <div>
              <h2 className="panel-card__title">Today&rsquo;s Tasks</h2>
              <p className="panel-card__subtitle">
                {tasksToShow.filter((t) => t.completed).length} of {tasksToShow.length} completed
              </p>
            </div>
            <Link to="/tasks" className="panel-card__link">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {tasksToShow.length > 0 ? (
            <div className="tasks-stack">
              {tasksToShow.map((task) => (
                <TaskCard key={task.id} task={task} onToggle={toggleTask} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No tasks scheduled for today.</p>
              <Link to="/tasks" className="empty-state__link">
                Go to Daily Tasks
              </Link>
            </div>
          )}
        </section>
      );
    }

    if (widgetId === 'recent') {
      return (
        <section key="recent" className="panel-card" aria-label="Recently completed topics">
          <div className="panel-card__header">
            <div>
              <h2 className="panel-card__title">Recently Completed</h2>
              <p className="panel-card__subtitle">Latest curriculum wins</p>
            </div>
            <Link to="/learning" className="panel-card__link">
              My Learning <ArrowRight size={14} />
            </Link>
          </div>

          {stats.recentlyCompletedTopics.length > 0 ? (
            <ul className="recent-list">
              {stats.recentlyCompletedTopics.map((topic) => (
                <li key={topic.id} className="recent-item">
                  <span
                    className="recent-item__dot"
                    style={{ backgroundColor: topic.categoryColor }}
                    aria-hidden="true"
                  />
                  <div className="recent-item__body">
                    <p className="recent-item__title">{topic.title}</p>
                    <p className="recent-item__meta">
                      {topic.categoryName} · {getRelativeTime(topic.completedAt)}
                    </p>
                  </div>
                  <span className="recent-item__hours">{topic.hours}h</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state">
              <Sparkles size={20} className="empty-state__icon" />
              <p>Complete a topic to see your recent wins here.</p>
            </div>
          )}
        </section>
      );
    }

    return null;
  };

  // Group adjacent bottom widgets (`tasks` + `recent`) side-by-side cleanly
  const renderedMainBlocks = [];
  for (let i = 0; i < mainWidgets.length; i += 1) {
    const currentId = mainWidgets[i];
    const nextId = mainWidgets[i + 1];
    const isPairable = (id) => id === 'tasks' || id === 'recent';
    if (isPairable(currentId) && isPairable(nextId)) {
      renderedMainBlocks.push(
        <div key={`pair-${currentId}-${nextId}`} className="dashboard__bottom-grid">
          {renderMainWidget(currentId)}
          {renderMainWidget(nextId)}
        </div>
      );
      i += 1;
    } else {
      renderedMainBlocks.push(renderMainWidget(currentId));
    }
  }

  const hasVisibleAside = asideWidgets.length > 0;
  const hasVisibleMain = mainWidgets.length > 0;

  return (
    <div className={`dashboard ${!hasVisibleAside ? 'dashboard--no-aside' : ''}`}>
      <div className="dashboard__main">
        <div className="dashboard__toolbar">
          <button
            type="button"
            className="dashboard__customize-btn"
            onClick={() => setIsCustomizerOpen(true)}
          >
            <SlidersHorizontal size={14} />
            <span>Customize</span>
          </button>
        </div>

        {hasVisibleMain ? (
          renderedMainBlocks
        ) : (
          <div className="dashboard__empty-widgets">
            <SlidersHorizontal size={24} aria-hidden="true" />
            <h2>All main widgets are hidden</h2>
            <p>Restore widgets or reset to the default layout to bring your overview back.</p>
            <div className="dashboard__empty-actions">
              <button
                type="button"
                className="dashboard__customize-btn"
                onClick={() => setIsCustomizerOpen(true)}
              >
                Customize dashboard
              </button>
              <button
                type="button"
                className="dashboard__customize-btn"
                onClick={resetDashboardConfig}
              >
                Reset defaults
              </button>
            </div>
          </div>
        )}
      </div>

      {hasVisibleAside && (
        <aside className="dashboard__aside" aria-label="Goals and developed areas">
          {asideWidgets.map((widgetId) => {
            if (widgetId === 'upcomingGoals') {
              return (
                <UpcomingGoalsPanel
                  key="upcomingGoals"
                  goals={stats.upcomingGoals}
                  showSummary={statFlags.goalSummaryStats !== false}
                  summary={{
                    total: stats.totalGoals,
                    active: stats.activeGoals,
                    completed: stats.completedGoals,
                    overdue: stats.overdueGoals,
                  }}
                />
              );
            }
            if (widgetId === 'areas') {
              return <LearningAreasPanel key="areas" categories={stats.categoryProgress} />;
            }
            return null;
          })}
        </aside>
      )}

      {isCustomizerOpen && (
        <DashboardCustomizer
          config={dashboardConfig}
          onSave={updateDashboardConfig}
          onReset={resetDashboardConfig}
          onClose={() => setIsCustomizerOpen(false)}
        />
      )}
    </div>
  );
}

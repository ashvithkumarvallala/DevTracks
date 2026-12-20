import { Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  MoreHorizontal,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import { getRelativeTime } from '../utils/dateHelpers';
import { formatLastActive } from '../utils/streakHelpers';
import ProfileCard from '../components/ProfileCard';
import StatCard from '../components/StatCard';
import LearningChart from '../components/LearningChart';
import TaskCard from '../components/TaskCard';
import UpcomingGoalsPanel from '../components/UpcomingGoalsPanel';
import LearningAreasPanel from '../components/LearningAreasPanel';
import './Dashboard.css';

export default function Dashboard() {
  const { data, stats, toggleTask } = useDevTrack();

  const tasksToShow = stats.todaysTasks.length
    ? stats.todaysTasks
    : data.tasks.slice(0, 4);

  return (
    <div className="dashboard">
      {/* Main Left Column */}
      <div className="dashboard__main">
        {/* Top Row: Profile + Pastel Stat Cards + Active Tracks Strip */}
        <div className="dashboard__hero-grid">
          <ProfileCard
            name={data.profile.name}
            role={data.profile.role}
            overallProgress={stats.overallProgress}
            totalHours={stats.totalHours}
            completedTopics={stats.completedTopics}
            streak={stats.streak}
            longestStreak={stats.longestStreak}
            lastActive={formatLastActive(stats.lastActiveDate)}
          />

          <div className="dashboard__stats-column">
            <div className="dashboard__pastel-grid">
              <StatCard
                title="Completed Topics"
                value={`${stats.overallProgress}%`}
                subtitle={`${stats.completedTopics} of ${stats.totalTopics} topics done`}
                icon={Clock}
                variant="peach"
                to="/learning"
              />
              <StatCard
                title="Pending Tasks"
                value={`${stats.pendingTasks}`}
                subtitle={`${stats.taskCompletionRate}% avg. completed`}
                icon={CheckCircle2}
                variant="sky"
                to="/tasks"
              />
            </div>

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
          </div>
        </div>

        {/* Interactive Recharts Productivity Analytics */}
        <LearningChart activity={data.activity} />

        {/* Bottom Row: Today's Tasks & Recently Completed Topics */}
        <div className="dashboard__bottom-grid">
          <section className="panel-card" aria-label="Today's tasks">
            <div className="panel-card__header">
              <div>
                <h2 className="panel-card__title">Today&rsquo;s Tasks</h2>
                <p className="panel-card__subtitle">
                  {tasksToShow.filter((t) => t.completed).length} of{' '}
                  {tasksToShow.length} completed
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

          <section className="panel-card" aria-label="Recently completed topics">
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
        </div>
      </div>

      {/* Right Side Panel (mirrors reference layout) */}
      <aside className="dashboard__aside" aria-label="Goals and developed areas">
        <UpcomingGoalsPanel
          goals={stats.upcomingGoals}
          summary={{
            total: stats.totalGoals,
            active: stats.activeGoals,
            completed: stats.completedGoals,
            overdue: stats.overdueGoals,
          }}
        />
        <LearningAreasPanel categories={stats.categoryProgress} />
      </aside>
    </div>
  );
}

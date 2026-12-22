import { useMemo } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  ListChecks,
  Info,
  PieChart as PieIcon,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import {
  buildCategoryHours,
  buildCategoryProgress,
  buildPriorityBreakdown,
  buildTopicStatus,
  formatHours,
  getDataNotes,
  pluralize,
} from '../utils/analyticsHelpers';
import { countUndatedCompletions, formatLastActive } from '../utils/streakHelpers';
import AnalyticsCard from '../components/AnalyticsCard';
import HoursTrendChart from '../components/HoursTrendChart';
import {
  TopicStatusChart,
  CategoryProgressChart,
  CategoryHoursChart,
  CategoryHoursLegend,
  TaskPriorityChart,
  TaskPriorityLegend,
} from '../components/AnalyticsCharts';
import './Analytics.css';

const ESTIMATE_NOTE =
  'Hours are the estimates entered for each topic. They are not time actually tracked.';

export default function Analytics() {
  const { data, stats, categories } = useDevTrack();

  const topics = useMemo(() => (Array.isArray(data.topics) ? data.topics : []), [data.topics]);
  const tasks = useMemo(() => (Array.isArray(data.tasks) ? data.tasks : []), [data.tasks]);

  const topicStatus = useMemo(
    () => buildTopicStatus(stats.completedTopics, stats.pendingTopics),
    [stats.completedTopics, stats.pendingTopics]
  );
  const progressRows = useMemo(
    () => buildCategoryProgress(stats.categoryProgress),
    [stats.categoryProgress]
  );
  const hoursRows = useMemo(
    () => buildCategoryHours(stats.categoryProgress),
    [stats.categoryProgress]
  );
  const priority = useMemo(() => buildPriorityBreakdown(tasks), [tasks]);
  const notes = useMemo(
    () => getDataNotes({ topics, categories, tasks }),
    [topics, categories, tasks]
  );

  const undatedTasks = countUndatedCompletions({ topics, tasks }).tasks;

  const hasTopics = topicStatus.total > 0;
  const hasHours = hoursRows.some((row) => row.totalHours > 0);

  const progressSummary = progressRows
    .map((row) =>
      row.total === 0 ? `${row.name}: no topics` : `${row.name}: ${row.percentage}% (${row.completed} of ${row.total})`
    )
    .join('; ');
  const hoursSummary = hoursRows
    .map(
      (row) =>
        `${row.name}: ${formatHours(row.completedHours)} completed, ${formatHours(row.remainingHours)} remaining (estimated)`
    )
    .join('; ');
  const prioritySummary = priority.rows
    .map((row) => `${row.label}: ${row.completed} completed, ${row.pending} pending`)
    .join('; ');

  const dataNotes = [
    notes.undatedCompletedTopics > 0 &&
      `${pluralize(notes.undatedCompletedTopics, 'completed topic')} ${
        notes.undatedCompletedTopics === 1 ? 'has' : 'have'
      } no valid completion date, so ${
        notes.undatedCompletedTopics === 1 ? 'it is' : 'they are'
      } left out of the trend chart.`,
    notes.uncategorizedTopics > 0 &&
      `${pluralize(notes.uncategorizedTopics, 'topic')} ${
        notes.uncategorizedTopics === 1 ? 'belongs' : 'belong'
      } to a category that no longer exists, so ${
        notes.uncategorizedTopics === 1 ? 'it is' : 'they are'
      } left out of the category charts.`,
    notes.unclassifiedTasks > 0 &&
      `${pluralize(notes.unclassifiedTasks, 'task')} ${
        notes.unclassifiedTasks === 1 ? 'has' : 'have'
      } no recognised priority, so ${
        notes.unclassifiedTasks === 1 ? 'it is' : 'they are'
      } left out of the priority chart.`,
    undatedTasks > 0 &&
      `${pluralize(undatedTasks, 'completed task')} ${
        undatedTasks === 1 ? 'has' : 'have'
      } no completion date (completed before dates were recorded), so ${
        undatedTasks === 1 ? 'it does' : 'they do'
      } not count toward activity streaks.`,
  ].filter(Boolean);

  const streakHint = stats.activeToday
    ? 'You have been active today'
    : stats.streak > 0
      ? 'Complete a topic or task today to keep it going'
      : 'Complete a topic or task to start a streak';

  return (
    <div className="analytics-page">
      {/* Summary tiles (existing context stats) */}
      <section className="analytics-stats" aria-label="Learning summary">
        <div className="analytics-stat">
          <span className="analytics-stat__icon analytics-stat__icon--blue" aria-hidden="true">
            <BookOpen size={17} />
          </span>
          <div>
            <p className="analytics-stat__label">Overall progress</p>
            <p className="analytics-stat__value">{stats.overallProgress}%</p>
            <p className="analytics-stat__hint">
              {stats.completedTopics} of {stats.totalTopics} topics
            </p>
          </div>
        </div>

        <div className="analytics-stat">
          <span className="analytics-stat__icon analytics-stat__icon--emerald" aria-hidden="true">
            <CheckCircle2 size={17} />
          </span>
          <div>
            <p className="analytics-stat__label">Topics pending</p>
            <p className="analytics-stat__value">{stats.pendingTopics}</p>
            <p className="analytics-stat__hint">{stats.completedTopics} completed</p>
          </div>
        </div>

        <div className="analytics-stat">
          <span className="analytics-stat__icon analytics-stat__icon--violet" aria-hidden="true">
            <Clock size={17} />
          </span>
          <div>
            <p className="analytics-stat__label">Estimated hours done</p>
            <p className="analytics-stat__value">{formatHours(stats.totalHours)}</p>
            <p className="analytics-stat__hint">Estimates, not tracked time</p>
          </div>
        </div>

        <div className="analytics-stat">
          <span className="analytics-stat__icon analytics-stat__icon--amber" aria-hidden="true">
            <ListChecks size={17} />
          </span>
          <div>
            <p className="analytics-stat__label">Task completion</p>
            <p className="analytics-stat__value">{stats.taskCompletionRate}%</p>
            <p className="analytics-stat__hint">
              {stats.completedTasks} of {stats.totalTasks} tasks
            </p>
          </div>
        </div>
      </section>

      {/* Activity streaks: based on completion dates, NOT on study hours */}
      <section className="analytics-streaks" aria-label="Activity streaks">
        <div className="analytics-streaks__intro">
          <span className="analytics-stat__icon analytics-stat__icon--amber" aria-hidden="true">
            <Flame size={17} />
          </span>
          <div>
            <h3 className="analytics-streaks__title">Activity streak</h3>
            <p className="analytics-streaks__text">
              A day counts when you complete at least one topic or task. This measures activity,
              not hours studied.
            </p>
          </div>
        </div>

        <dl className="analytics-streaks__grid">
          <div className="analytics-streaks__item">
            <dt>Current streak</dt>
            <dd>{pluralize(stats.streak, 'day')}</dd>
            <p>{streakHint}</p>
          </div>
          <div className="analytics-streaks__item">
            <dt>Longest streak</dt>
            <dd>{pluralize(stats.longestStreak, 'day')}</dd>
            <p>Best run of consecutive active days</p>
          </div>
          <div className="analytics-streaks__item">
            <dt>Total active days</dt>
            <dd>{stats.totalActiveDays}</dd>
            <p>Days with at least one completion</p>
          </div>
          <div className="analytics-streaks__item">
            <dt>Last active</dt>
            <dd>{formatLastActive(stats.lastActiveDate) || 'No activity yet'}</dd>
            <p>Most recent completion date</p>
          </div>
        </dl>
      </section>

      <div className="analytics-grid">
        <AnalyticsCard
          title="Completed vs pending topics"
          subtitle="Share of all your learning topics that are done."
          summary={`${topicStatus.completed} of ${pluralize(topicStatus.total, 'topic')} completed (${topicStatus.percentage}%), ${topicStatus.pending} pending.`}
          isEmpty={!hasTopics}
          emptyIcon={PieIcon}
          emptyTitle="No topics yet"
          emptyMessage="Add topics on My Learning to see how many are completed."
        >
          <TopicStatusChart status={topicStatus} />
        </AnalyticsCard>

        <AnalyticsCard
          title="Category progress"
          subtitle="Percentage of topics completed in each learning track."
          summary={progressSummary}
          isEmpty={!hasTopics}
          emptyTitle="No category progress yet"
          emptyMessage="Add topics to a learning track to see its progress."
        >
          <CategoryProgressChart rows={progressRows} />
        </AnalyticsCard>

        <AnalyticsCard
          title="Learning hours by category (estimated)"
          subtitle="Estimated hours for completed and remaining topics in each track."
          legend={hasHours ? <CategoryHoursLegend /> : null}
          summary={hoursSummary}
          isEmpty={!hasHours}
          emptyIcon={Clock}
          emptyTitle="No estimated hours yet"
          emptyMessage="Topics with estimated hours will appear here."
          footnote={<p>{ESTIMATE_NOTE}</p>}
        >
          <CategoryHoursChart rows={hoursRows} />
        </AnalyticsCard>

        <AnalyticsCard
          title="Task completion by priority"
          subtitle="Completed and pending daily tasks for each priority level."
          legend={priority.total > 0 ? <TaskPriorityLegend /> : null}
          summary={prioritySummary}
          isEmpty={priority.total === 0}
          emptyIcon={ListChecks}
          emptyTitle="No tasks yet"
          emptyMessage="Add tasks on Daily Tasks to compare completion across priorities."
        >
          <TaskPriorityChart rows={priority.rows} />
        </AnalyticsCard>

        <HoursTrendChart topics={topics} categories={categories} />
      </div>

      <section className="analytics-notes" aria-label="About this data">
        <h3 className="analytics-notes__title">
          <Info size={16} aria-hidden="true" /> About this data
        </h3>
        <ul>
          <li>
            Every chart is calculated from your saved topics and tasks. Nothing is estimated or
            filled in for missing history.
          </li>
          <li>{ESTIMATE_NOTE}</li>
          <li>
            Not tracked yet, so not shown here: actual time spent studying and goal progress over
            time.
          </li>
          <li>
            Activity streaks use the completion dates of topics and tasks. Task completion dates
            are recorded from now on, so only completions made after this update count.
          </li>
          {dataNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

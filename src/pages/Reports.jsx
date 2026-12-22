import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  CheckCircle2,
  ClipboardList,
  BookOpen,
  Target,
  Clock,
  Info,
  TrendingUp,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import {
  buildProductivityReport,
  getPresetDateRange,
} from '../utils/reportsHelpers';
import { formatReadableDate } from '../utils/dateHelpers';
import AnalyticsCard from '../components/AnalyticsCard';
import AnalyticsTooltip from '../components/AnalyticsTooltip';
import ProgressBar from '../components/ProgressBar';
import './Analytics.css';
import './Reports.css';

const PERIODS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'custom', label: 'Custom range' },
];

export default function Reports() {
  const { data, categories, goals } = useDevTrack();
  const [period, setPeriod] = useState('weekly');
  const defaultRange = useMemo(() => getPresetDateRange('weekly'), []);
  const [customRange, setCustomRange] = useState({
    startKey: defaultRange.startKey,
    endKey: defaultRange.endKey,
  });

  const activeRange = useMemo(() => {
    if (period === 'custom') return customRange;
    return getPresetDateRange(period);
  }, [period, customRange]);

  const report = useMemo(
    () =>
      buildProductivityReport({
        tasks: data.tasks,
        goals,
        topics: data.topics,
        categories,
        startKey: activeRange.startKey,
        endKey: activeRange.endKey,
      }),
    [data.tasks, goals, data.topics, categories, activeRange.startKey, activeRange.endKey]
  );

  const rangeLabel = report.valid
    ? `${formatReadableDate(`${activeRange.startKey}T12:00:00`)} – ${formatReadableDate(`${activeRange.endKey}T12:00:00`)}`
    : 'Invalid date range';

  const handleSelectPeriod = (nextPeriod) => {
    setPeriod(nextPeriod);
    if (nextPeriod !== 'custom') {
      const preset = getPresetDateRange(nextPeriod);
      setCustomRange({ startKey: preset.startKey, endKey: preset.endKey });
    }
  };

  return (
    <div className="reports-page">
      {/* Period Controls */}
      <section className="reports-toolbar" aria-label="Report period selection">
        <div className="reports-toolbar__left">
          <div className="analytics-pills" role="tablist" aria-label="Report timeframe">
            {PERIODS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={period === item.value}
                className={`analytics-pill ${period === item.value ? 'analytics-pill--active' : ''}`}
                onClick={() => handleSelectPeriod(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="reports-range-label">{rangeLabel}</span>
        </div>

        <div className="reports-date-inputs">
          <label className="reports-date-field">
            <span>From</span>
            <input
              type="date"
              value={activeRange.startKey}
              onChange={(e) => {
                setPeriod('custom');
                setCustomRange((prev) => ({ ...prev, startKey: e.target.value }));
              }}
            />
          </label>
          <label className="reports-date-field">
            <span>To</span>
            <input
              type="date"
              value={activeRange.endKey}
              onChange={(e) => {
                setPeriod('custom');
                setCustomRange((prev) => ({ ...prev, endKey: e.target.value }));
              }}
            />
          </label>
        </div>
      </section>

      {!report.valid ? (
        <div className="reports-error" role="alert">
          {report.error} Ensure the start date is on or before the end date.
        </div>
      ) : (
        <>
          {/* Summary KPI Grid */}
          <section className="reports-kpis" aria-label="Productivity report metrics">
            <div className="analytics-stat">
              <span className="analytics-stat__icon analytics-stat__icon--blue" aria-hidden="true">
                <ClipboardList size={17} />
              </span>
              <div>
                <p className="analytics-stat__label">Tasks created</p>
                <p className="analytics-stat__value">{report.summary.tasksCreated}</p>
                <p className="analytics-stat__hint">
                  {report.summary.overdueOpenTasks} open overdue overall
                </p>
              </div>
            </div>

            <div className="analytics-stat">
              <span className="analytics-stat__icon analytics-stat__icon--emerald" aria-hidden="true">
                <CheckCircle2 size={17} />
              </span>
              <div>
                <p className="analytics-stat__label">Tasks completed</p>
                <p className="analytics-stat__value">{report.summary.tasksCompleted}</p>
                <p className="analytics-stat__hint">
                  {report.summary.taskCompletionRate}%{' '}
                  {report.summary.usedOverallTaskRate ? 'overall rate' : 'completion rate'}
                </p>
              </div>
            </div>

            <div className="analytics-stat">
              <span className="analytics-stat__icon analytics-stat__icon--violet" aria-hidden="true">
                <BookOpen size={17} />
              </span>
              <div>
                <p className="analytics-stat__label">Topics completed</p>
                <p className="analytics-stat__value">{report.summary.topicsCompleted}</p>
                <p className="analytics-stat__hint">
                  {report.summary.topicHours}h est. in period
                </p>
              </div>
            </div>

            <div className="analytics-stat">
              <span className="analytics-stat__icon analytics-stat__icon--amber" aria-hidden="true">
                <Target size={17} />
              </span>
              <div>
                <p className="analytics-stat__label">Goal progress</p>
                <p className="analytics-stat__value">{report.summary.avgGoalProgress}%</p>
                <p className="analytics-stat__hint">
                  {report.summary.completedGoals}/{report.summary.totalGoals} completed
                  {report.summary.overdueGoals > 0 ? ` · ${report.summary.overdueGoals} overdue` : ''}
                </p>
              </div>
            </div>
          </section>

          {/* Charts Grid */}
          <div className="analytics-grid">
            <AnalyticsCard
              wide
              title="Productivity trend"
              subtitle={`Tasks created, tasks completed, and topics completed (${
                report.bucketSize === 7 ? 'weekly buckets' : 'daily bars'
              }).`}
              legend={
                <ul className="analytics-legend">
                  <li className="analytics-legend__item">
                    <span className="analytics-legend__dot" style={{ backgroundColor: 'var(--accent-blue)' }} />
                    Tasks created
                  </li>
                  <li className="analytics-legend__item">
                    <span className="analytics-legend__dot" style={{ backgroundColor: 'var(--accent-emerald)' }} />
                    Tasks completed
                  </li>
                  <li className="analytics-legend__item">
                    <span className="analytics-legend__dot" style={{ backgroundColor: 'var(--accent-violet)' }} />
                    Topics completed
                  </li>
                </ul>
              }
              summary={`Created ${report.summary.tasksCreated} tasks, completed ${report.summary.tasksCompleted} tasks and ${report.summary.topicsCompleted} topics in this period.`}
              isEmpty={!report.hasActivity}
              emptyIcon={TrendingUp}
              emptyTitle="No recorded activity in this range"
              emptyMessage="Complete a task or learning topic, or choose a wider date range, to see your real productivity trends."
            >
              <ResponsiveContainer width="100%" height={270}>
                <BarChart data={report.trendRows} margin={{ top: 10, right: 14, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  />
                  <Tooltip content={<AnalyticsTooltip hideZero={false} />} />
                  <Bar dataKey="tasksCreated" name="Tasks created" fill="var(--accent-blue)" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="tasksCompleted" name="Tasks completed" fill="var(--accent-emerald)" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="topicsCompleted" name="Topics completed" fill="var(--accent-violet)" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </AnalyticsCard>

            <AnalyticsCard
              title="Learning hours completed (estimated)"
              subtitle="Estimated hours from topics completed within the selected range."
              summary={`${report.summary.topicHours} estimated hours completed in this range.`}
              isEmpty={report.summary.topicHours === 0}
              emptyIcon={Clock}
              emptyTitle="No completed topic hours in range"
              emptyMessage="Mark learning topics complete during this period to populate this trend."
            >
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={report.trendRows} margin={{ top: 10, right: 16, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                  />
                  <Tooltip content={<AnalyticsTooltip unit="h" hideZero={false} />} />
                  <Line
                    type="monotone"
                    dataKey="topicHours"
                    name="Estimated hours"
                    stroke="var(--accent-amber)"
                    strokeWidth={2.4}
                    dot={{ r: 3, fill: 'var(--accent-amber)' }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </AnalyticsCard>

            <AnalyticsCard
              title="Goal progress snapshot"
              subtitle={`Current completion percentage across ${report.summary.totalGoals} saved goals (${report.summary.goalsDueInRange} due in range).`}
              summary={`Average goal progress is ${report.summary.avgGoalProgress}%.`}
              isEmpty={report.goalChartRows.length === 0}
              emptyIcon={Target}
              emptyTitle="No goals created yet"
              emptyMessage="Add weekly or monthly goals to track their progress here."
            >
              <ResponsiveContainer width="100%" height={240}>
                <BarChart
                  data={report.goalChartRows}
                  layout="vertical"
                  margin={{ top: 6, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border-subtle)" />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                  />
                  <Tooltip content={<AnalyticsTooltip unit="%" hideZero={false} />} />
                  <Bar dataKey="percentage" name="Progress" radius={[0, 6, 6, 0]}>
                    {report.goalChartRows.map((row) => (
                      <Cell
                        key={row.fullTitle}
                        fill={
                          row.status === 'completed'
                            ? 'var(--accent-emerald)'
                            : row.status === 'overdue'
                              ? 'var(--accent-coral)'
                              : 'var(--accent-blue)'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </AnalyticsCard>
          </div>

          {/* Learning Category Breakdown */}
          <section className="reports-table-card" aria-label="Learning topic completion by category">
            <div className="reports-table-card__header">
              <div>
                <h3>Learning Topic Completion by Category</h3>
                <p>Topics completed during {rangeLabel} compared against overall track progress.</p>
              </div>
            </div>

            {report.categoryRows.length > 0 ? (
              <div className="reports-cat-list">
                {report.categoryRows.map((cat) => (
                  <div key={cat.id} className="reports-cat-row">
                    <div className="reports-cat-row__name">
                      <span
                        className="reports-cat-row__dot"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      <span>{cat.name}</span>
                    </div>
                    <div className="reports-cat-row__bar">
                      <ProgressBar value={cat.overallPct} color={cat.color} height={8} />
                    </div>
                    <span className="reports-cat-row__stat">
                      +{cat.completedInRange} in period ({cat.hoursInRange}h)
                    </span>
                    <span className="reports-cat-row__total">
                      {cat.completedAll}/{cat.totalTopics} ({cat.overallPct}%)
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="reports-empty-inline">No categories yet.</p>
            )}
          </section>

          {/* Data Integrity Notes */}
          <section className="analytics-notes" aria-label="About this report">
            <h3 className="analytics-notes__title">
              <Info size={16} aria-hidden="true" /> About this report
            </h3>
            <ul>
              <li>
                All metrics are calculated directly from your persisted Supabase tasks, goals, and
                learning topics. No sample or synthetic activity is generated.
              </li>
              <li>
                Topic hours reflect the estimated hours stored on each completed topic, not live
                time-tracking sessions.
              </li>
              {report.notes.undatedCompletedTasks > 0 && (
                <li>
                  {report.notes.undatedCompletedTasks} completed task(s) have no completion date
                  and are excluded from period trend bars.
                </li>
              )}
              {report.notes.undatedCompletedTopics > 0 && (
                <li>
                  {report.notes.undatedCompletedTopics} completed topic(s) have no completion date
                  and are excluded from period trend bars.
                </li>
              )}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

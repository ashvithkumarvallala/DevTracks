import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { CHART_RANGES } from '../utils/constants';
import {
  RANGE_CONFIG,
  buildTrendData,
  formatHours,
  pluralize,
} from '../utils/analyticsHelpers';
import AnalyticsCard from './AnalyticsCard';
import AnalyticsTooltip from './AnalyticsTooltip';

const METRICS = [
  { value: 'hours', label: 'Hours' },
  { value: 'topics', label: 'Topics completed' },
];

const RANGE_OPTIONS = CHART_RANGES.filter((option) => RANGE_CONFIG[option.value]);

// 5. Learning trend: topics completed per period, stacked by category.
// Built only from the completion dates stored on completed topics.
export default function HoursTrendChart({ topics, categories }) {
  const [range, setRange] = useState('month');
  const [metric, setMetric] = useState('hours');
  const [hiddenIds, setHiddenIds] = useState({});

  const trend = useMemo(
    () => buildTrendData({ topics, categories, range, metric }),
    [topics, categories, range, metric]
  );

  const visibleSeries = useMemo(
    () => trend.series.filter((item) => !hiddenIds[item.id]),
    [trend.series, hiddenIds]
  );

  const visibleTotal = useMemo(
    () =>
      trend.rows.reduce(
        (sum, row) => sum + visibleSeries.reduce((inner, item) => inner + (row[item.key] || 0), 0),
        0
      ),
    [trend.rows, visibleSeries]
  );

  const isHours = metric === 'hours';
  const rangeInfo = RANGE_CONFIG[range];

  const toggleSeries = (id) => setHiddenIds((prev) => ({ ...prev, [id]: !prev[id] }));

  // Work out which empty state (if any) applies
  let empty = null;
  if (trend.datedCompletedCount === 0) {
    empty = {
      title: 'No completion history yet',
      message:
        'Mark topics as complete on My Learning and they will appear here on the day you complete them.',
      action: (
        <Link to="/learning" className="analytics-empty__link">
          Go to My Learning
        </Link>
      ),
    };
  } else if (visibleSeries.length === 0) {
    empty = {
      title: 'All categories are hidden',
      message: 'Turn a category back on in the legend to see the chart.',
    };
  } else if (visibleTotal === 0) {
    if (trend.rangeTopics === 0) {
      empty = {
        title: 'No topics completed in this period',
        message:
          'This only reflects completed topics. It does not mean you did not study during this time.',
      };
    } else if (trend.rangeTotal === 0 || (isHours && trend.rangeHours === 0)) {
      empty = {
        title: 'No estimated hours in this period',
        message:
          'The topics completed in this period have no estimated hours. Switch to “Topics completed” to see them.',
      };
    } else {
      empty = {
        title: 'Nothing to show for this selection',
        message: 'The visible categories have no completed topics in this period.',
      };
    }
  }

  const summary = empty
    ? `${empty.title}. ${empty.message}`
    : `${isHours ? 'Estimated hours of completed topics' : 'Topics completed'}, ${
        rangeInfo.description.toLowerCase()
      }. Total ${
        isHours ? formatHours(trend.rangeTotal) : pluralize(trend.rangeTotal, 'topic')
      }.${trend.peak ? ` Busiest period: ${trend.peak.label} with ${
        isHours ? formatHours(trend.peak.total) : pluralize(trend.peak.total, 'topic')
      }.` : ''}`;

  const controls = (
    <>
      <div className="analytics-pills" role="group" aria-label="Trend metric">
        {METRICS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`analytics-pill ${metric === option.value ? 'analytics-pill--active' : ''}`}
            aria-pressed={metric === option.value}
            onClick={() => setMetric(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="analytics-pills" role="group" aria-label="Trend time range">
        {RANGE_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`analytics-pill ${range === option.value ? 'analytics-pill--active' : ''}`}
            aria-pressed={range === option.value}
            onClick={() => setRange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </>
  );

  const legend =
    trend.datedCompletedCount > 0 ? (
      <div className="analytics-toggles" role="group" aria-label="Toggle categories in the trend">
        {trend.series.map((item) => {
          const isHidden = Boolean(hiddenIds[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              className={`analytics-toggle ${isHidden ? 'analytics-toggle--muted' : ''}`}
              aria-pressed={!isHidden}
              onClick={() => toggleSeries(item.id)}
            >
              <span
                className="analytics-toggle__dot"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span>{item.name}</span>
            </button>
          );
        })}
      </div>
    ) : null;

  return (
    <AnalyticsCard
      wide
      title={isHours ? 'Learning hours trend (estimated)' : 'Topics completed trend'}
      subtitle={
        <>
          {isHours
            ? 'Estimated hours of completed topics, credited on the day each topic was completed.'
            : 'Number of topics completed in each period.'}{' '}
          <span className="analytics-card__range">{rangeInfo.description}</span>
        </>
      }
      controls={controls}
      legend={legend}
      summary={summary}
      isEmpty={Boolean(empty)}
      emptyIcon={TrendingUp}
      emptyTitle={empty?.title}
      emptyMessage={empty?.message}
      emptyAction={empty?.action}
      footnote={
        <>
          <p>
            Hours are the estimates entered for each topic, not time actually tracked. A period
            with no bars means no topic was completed then, not that you did not study. Unchecking
            or deleting a topic removes it from this chart.
          </p>
          <p>
            This chart uses topic completion dates. The Dashboard &ldquo;Focusing&rdquo; chart
            uses separate sample activity data, so the two will differ.
          </p>
        </>
      }
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={trend.rows} margin={{ top: 10, right: 8, left: -6, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="var(--border-subtle)" />
          <XAxis
            dataKey="label"
            interval="preserveStartEnd"
            minTickGap={14}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 12, fontWeight: 500 }}
            dy={6}
          />
          <YAxis
            allowDecimals={isHours}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
            width={44}
            tickFormatter={isHours ? (value) => `${value}h` : undefined}
          />
          <Tooltip
            content={
              <AnalyticsTooltip
                unit={isHours ? 'h' : ' topics'}
                unitSingular={isHours ? 'h' : ' topic'}
                showTotal
                emptyText={isHours ? 'No estimated hours completed' : 'No topics completed'}
              />
            }
            cursor={{ fill: 'var(--bg-hover)', opacity: 0.55 }}
          />
          {visibleSeries.map((item) => (
            <Bar
              key={item.id}
              dataKey={item.key}
              name={item.name}
              stackId="trend"
              fill={item.color}
              maxBarSize={28}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </AnalyticsCard>
  );
}

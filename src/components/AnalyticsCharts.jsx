import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from 'recharts';
import AnalyticsTooltip from './AnalyticsTooltip';

const AXIS_TICK = { fill: 'var(--text-muted)', fontSize: 12 };
const CATEGORY_TICK = { fill: 'var(--text-secondary)', fontSize: 12, fontWeight: 500 };
const BAR_CURSOR = { fill: 'var(--bg-hover)', opacity: 0.55 };

function ChartLegend({ items, label }) {
  return (
    <ul className="analytics-legend" aria-label={label}>
      {items.map((item) => (
        <li key={item.label} className="analytics-legend__item">
          <span
            className="analytics-legend__dot"
            style={{ backgroundColor: item.color, opacity: item.opacity ?? 1 }}
            aria-hidden="true"
          />
          <span>{item.label}</span>
          {item.count !== undefined && (
            <strong className="analytics-legend__count">{item.count}</strong>
          )}
        </li>
      ))}
    </ul>
  );
}

// 1. Completed vs pending topics (donut)
export function TopicStatusChart({ status }) {
  const visibleSlices = status.slices.filter((slice) => slice.value > 0);

  return (
    <div className="analytics-donut">
      <div className="analytics-donut__chart">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Tooltip content={<AnalyticsTooltip />} />
            <Pie
              data={visibleSlices}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="90%"
              paddingAngle={visibleSlices.length > 1 ? 3 : 0}
              startAngle={90}
              endAngle={-270}
              stroke="var(--bg-surface)"
              strokeWidth={2}
            >
              {visibleSlices.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="analytics-donut__center" aria-hidden="true">
          <strong>{status.percentage}%</strong>
          <span>
            {status.completed} of {status.total} done
          </span>
        </div>
      </div>
      <ChartLegend
        label="Topic status"
        items={status.slices.map((slice) => ({
          label: slice.name,
          color: slice.color,
          count: slice.value,
        }))}
      />
    </div>
  );
}

// 2. Category-wise learning progress (horizontal bars, completion %)
export function CategoryProgressChart({ rows }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, rows.length * 46 + 28)}>
      <BarChart
        data={rows}
        layout="vertical"
        margin={{ top: 4, right: 44, left: 4, bottom: 4 }}
      >
        <CartesianGrid horizontal={false} stroke="var(--border-subtle)" />
        <XAxis
          type="number"
          domain={[0, 100]}
          ticks={[0, 25, 50, 75, 100]}
          tickFormatter={(value) => `${value}%`}
          axisLine={false}
          tickLine={false}
          tick={AXIS_TICK}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={100}
          axisLine={false}
          tickLine={false}
          tick={CATEGORY_TICK}
        />
        <Tooltip content={<AnalyticsTooltip />} cursor={BAR_CURSOR} />
        <Bar
          dataKey="percentage"
          name="Progress"
          barSize={14}
          radius={[0, 8, 8, 0]}
          background={{ fill: 'var(--bg-muted)', radius: 8 }}
        >
          {rows.map((row) => (
            <Cell key={row.id} fill={row.color} />
          ))}
          <LabelList
            dataKey="percentage"
            position="right"
            formatter={(value) => `${value}%`}
            fill="var(--text-secondary)"
            fontSize={12}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// 3. Estimated learning hours by category (stacked: completed solid, remaining tinted)
export function CategoryHoursChart({ rows }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
        <BarChart data={rows} margin={{ top: 10, right: 8, left: -6, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="var(--border-subtle)" />
          <XAxis
            dataKey="label"
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={CATEGORY_TICK}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={AXIS_TICK}
            width={44}
            tickFormatter={(value) => `${value}h`}
          />
          <Tooltip content={<AnalyticsTooltip />} cursor={BAR_CURSOR} />
          <Bar dataKey="completedHours" name="Completed (est.)" stackId="hours" maxBarSize={38}>
            {rows.map((row) => (
              <Cell key={row.id} fill={row.color} />
            ))}
          </Bar>
          <Bar
            dataKey="remainingHours"
            name="Remaining (est.)"
            stackId="hours"
            maxBarSize={38}
            radius={[8, 8, 0, 0]}
          >
            {rows.map((row) => (
              <Cell key={row.id} fill={row.color} fillOpacity={0.3} />
            ))}
          </Bar>
        </BarChart>
    </ResponsiveContainer>
  );
}

export function CategoryHoursLegend() {
  return (
    <ChartLegend
      label="Hours legend"
      items={[
        { label: 'Completed topics (estimated)', color: 'var(--text-secondary)' },
        { label: 'Remaining topics (estimated)', color: 'var(--text-secondary)', opacity: 0.3 },
      ]}
    />
  );
}

// 4. Task completion by priority (grouped bars)
export function TaskPriorityChart({ rows }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ top: 10, right: 8, left: -14, bottom: 4 }} barGap={6}>
        <CartesianGrid vertical={false} stroke="var(--border-subtle)" />
        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tick={CATEGORY_TICK}
          dy={6}
        />
        <YAxis
          allowDecimals={false}
          axisLine={false}
          tickLine={false}
          tick={AXIS_TICK}
          width={40}
        />
        <Tooltip content={<AnalyticsTooltip />} cursor={BAR_CURSOR} />
        <Bar
          dataKey="completed"
          name="Completed"
          fill="var(--accent-emerald)"
          radius={[6, 6, 0, 0]}
          maxBarSize={30}
        />
        <Bar
          dataKey="pending"
          name="Pending"
          fill="var(--accent-amber)"
          radius={[6, 6, 0, 0]}
          maxBarSize={30}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TaskPriorityLegend() {
  return (
    <ChartLegend
      label="Task status legend"
      items={[
        { label: 'Completed', color: 'var(--accent-emerald)' },
        { label: 'Pending', color: 'var(--accent-amber)' },
      ]}
    />
  );
}

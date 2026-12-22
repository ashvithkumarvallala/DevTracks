import { memo, useState, useRef, useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ChevronDown, Check } from 'lucide-react';
import { CHART_RANGES } from '../utils/constants';

const SERIES = [
  { key: 'coding', label: 'Python & Java', color: '#1D63F0' },
  { key: 'web', label: 'Web Dev', color: '#F5B718' },
  { key: 'dsa', label: 'DSA Practice', color: '#F06438' },
  { key: 'ml', label: 'Machine Learning', color: '#19C893' },
  { key: 'other', label: 'Other', color: '#7C3AED' },
];

function CustomTooltip({ active, payload, label, unit }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__label">{label}</p>
      <div className="chart-tooltip__rows">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="chart-tooltip__row">
            <span
              className="chart-tooltip__dot"
              style={{ backgroundColor: entry.color }}
            />
            <span className="chart-tooltip__name">{entry.name}</span>
            <span className="chart-tooltip__value">
              {entry.value} {unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LearningChart({ activity }) {
  const [range, setRange] = useState('month');
  const [hiddenKeys, setHiddenKeys] = useState({});
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const chartData = activity?.[range] || [];
  const activeOption =
    CHART_RANGES.find((opt) => opt.value === range) || CHART_RANGES[1];
  const unit = 'hrs';

  useEffect(() => {
    const handleOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const toggleSeries = (key) => {
    setHiddenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section className="chart-card" aria-label="Learning activity analytics">
      <div className="chart-card__header">
        <div>
          <h2 className="chart-card__title">Focusing</h2>
          <p className="chart-card__subtitle">Estimated hours of topics you completed</p>
        </div>

        <div className="chart-card__controls">
          <div className="chart-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className={`chart-dropdown__trigger ${
                menuOpen ? 'chart-dropdown__trigger--open' : ''
              }`}
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
            >
              <span>Range: {activeOption.label}</span>
              <ChevronDown
                size={15}
                className={`chart-dropdown__chevron ${
                  menuOpen ? 'chart-dropdown__chevron--open' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {menuOpen && (
              <ul className="chart-dropdown__menu" role="listbox" aria-label="Select time range">
                {CHART_RANGES.map((option) => {
                  const isActive = option.value === range;
                  return (
                    <li key={option.value} role="option" aria-selected={isActive}>
                      <button
                        type="button"
                        className={`chart-dropdown__option ${
                          isActive ? 'chart-dropdown__option--active' : ''
                        }`}
                        onClick={() => {
                          setRange(option.value);
                          setMenuOpen(false);
                        }}
                      >
                        <span>{option.label}</span>
                        {isActive && <Check size={14} strokeWidth={2.5} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="chart-legend" role="group" aria-label="Toggle activity series">
        {SERIES.map((series) => {
          const isHidden = Boolean(hiddenKeys[series.key]);
          return (
            <button
              key={series.key}
              type="button"
              className={`chart-legend__btn ${isHidden ? 'chart-legend__btn--muted' : ''}`}
              onClick={() => toggleSeries(series.key)}
              aria-pressed={!isHidden}
            >
              <span
                className="chart-legend__dot"
                style={{ backgroundColor: series.color }}
              />
              <span>{series.label}</span>
            </button>
          );
        })}
      </div>

      <div className="chart-card__canvas">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart
            data={chartData}
            margin={{ top: 10, right: 14, left: -18, bottom: 4 }}
          >
            <CartesianGrid
              vertical={true}
              horizontal={false}
              stroke="var(--border-subtle)"
              strokeDasharray="0"
            />
            <XAxis
              dataKey="period"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 12, fontWeight: 500 }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
              width={42}
            />
            <Tooltip
              content={<CustomTooltip unit={unit} />}
              cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1, strokeDasharray: '4 4' }}
            />
            {SERIES.map((series) =>
              hiddenKeys[series.key] ? null : (
                <Line
                  key={series.key}
                  type="monotone"
                  dataKey={series.key}
                  name={series.label}
                  stroke={series.color}
                  strokeWidth={2.2}
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: series.color,
                    stroke: 'var(--bg-surface)',
                    strokeWidth: 2,
                  }}
                />
              )
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

// `activity` only changes when topics change, so the chart is skipped for unrelated updates.
export default memo(LearningChart);

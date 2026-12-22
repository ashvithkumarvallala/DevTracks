// Shared Recharts tooltip for the Analytics page.
// Charts either attach `tooltipRows` (pre-formatted rows) to each data point, or let this
// component build rows from the series values Recharts passes in `payload`.
const round1 = (value) => Math.round(value * 10) / 10;

export default function AnalyticsTooltip({
  active,
  payload,
  label,
  unit = '',
  unitSingular,
  showTotal = false,
  hideZero = true,
  emptyText = 'No data',
}) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0]?.payload || {};
  const title =
    point.tooltipTitle ||
    point.fullLabel ||
    label ||
    (payload.length === 1 ? payload[0].name : '');

  const formatValue = (value) => {
    const suffix = value === 1 && unitSingular !== undefined ? unitSingular : unit;
    return `${value}${suffix}`;
  };

  let rows;
  let total = null;

  if (Array.isArray(point.tooltipRows)) {
    rows = point.tooltipRows;
  } else {
    const entries = payload.filter(
      (entry) => entry && (!hideZero || Number(entry.value) !== 0)
    );
    rows = entries.map((entry) => ({
      label: entry.name,
      value: formatValue(entry.value),
      color: entry.color || entry.payload?.fill,
    }));
    if (showTotal && entries.length > 0) {
      total = formatValue(round1(entries.reduce((sum, entry) => sum + (Number(entry.value) || 0), 0)));
    }
  }

  return (
    <div className="analytics-tooltip">
      {title && <p className="analytics-tooltip__title">{title}</p>}
      {rows.length > 0 ? (
        <div className="analytics-tooltip__rows">
          {rows.map((row) => (
            <div key={row.label} className="analytics-tooltip__row">
              {row.color && (
                <span
                  className="analytics-tooltip__dot"
                  style={{ backgroundColor: row.color, opacity: row.opacity ?? 1 }}
                  aria-hidden="true"
                />
              )}
              <span className="analytics-tooltip__name">{row.label}</span>
              <span className="analytics-tooltip__value">{row.value}</span>
            </div>
          ))}
          {total !== null && rows.length > 1 && (
            <div className="analytics-tooltip__row analytics-tooltip__row--total">
              <span className="analytics-tooltip__name">Total</span>
              <span className="analytics-tooltip__value">{total}</span>
            </div>
          )}
        </div>
      ) : (
        <p className="analytics-tooltip__empty">{emptyText}</p>
      )}
    </div>
  );
}

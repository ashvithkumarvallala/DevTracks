import { useId } from 'react';
import { BarChart3 } from 'lucide-react';

// Card wrapper shared by every Analytics chart: header, optional legend, chart area with an
// accessible text summary, a meaningful empty state, and an optional footnote.
export default function AnalyticsCard({
  title,
  subtitle,
  controls,
  legend,
  summary,
  isEmpty = false,
  emptyIcon: EmptyIcon = BarChart3,
  emptyTitle = 'Nothing to show yet',
  emptyMessage,
  emptyAction,
  footnote,
  wide = false,
  children,
}) {
  const headingId = useId();

  return (
    <section
      className={`analytics-card ${wide ? 'analytics-card--wide' : ''}`}
      aria-labelledby={headingId}
    >
      <div className="analytics-card__header">
        <div className="analytics-card__heading">
          <h3 id={headingId} className="analytics-card__title">
            {title}
          </h3>
          {subtitle && <p className="analytics-card__subtitle">{subtitle}</p>}
        </div>
        {controls && <div className="analytics-card__controls">{controls}</div>}
      </div>

      {legend}

      {isEmpty ? (
        <div className="analytics-empty" role="status">
          <EmptyIcon size={28} aria-hidden="true" />
          <h4>{emptyTitle}</h4>
          {emptyMessage && <p>{emptyMessage}</p>}
          {emptyAction}
        </div>
      ) : (
        <div className="analytics-card__canvas" role="img" aria-label={summary || title}>
          {children}
        </div>
      )}

      {footnote && <div className="analytics-card__footnote">{footnote}</div>}
    </section>
  );
}

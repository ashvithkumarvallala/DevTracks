import { useNavigate } from 'react-router-dom';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'peach',
  to,
}) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (to) navigate(to);
  };

  return (
    <button
      type="button"
      className={`stat-card stat-card--${variant}`}
      onClick={handleClick}
      aria-label={`${title}: ${value}. ${subtitle}`}
    >
      <div className="stat-card__top">
        <span className="stat-card__title">{title}</span>
        {Icon && (
          <span className="stat-card__icon" aria-hidden="true">
            <Icon size={17} strokeWidth={2.2} />
          </span>
        )}
      </div>

      <div className="stat-card__bottom">
        <span className="stat-card__value">{value}</span>
        <span className="stat-card__subtitle">{subtitle}</span>
      </div>
    </button>
  );
}

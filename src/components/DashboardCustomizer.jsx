import { useEffect, useState } from 'react';
import {
  X,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { DASHBOARD_WIDGETS, DASHBOARD_STAT_OPTIONS } from '../utils/constants';
import { moveWidgetOrder } from '../utils/dashboardConfig';
import './DashboardCustomizer.css';

const WIDGET_MAP = Object.fromEntries(DASHBOARD_WIDGETS.map((w) => [w.id, w]));

export default function DashboardCustomizer({ config, onSave, onReset, onClose }) {
  const [draft, setDraft] = useState(config);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const toggleWidget = (id) => {
    setDraft((prev) => {
      const hidden = prev.hiddenWidgets.includes(id)
        ? prev.hiddenWidgets.filter((item) => item !== id)
        : [...prev.hiddenWidgets, id];
      return { ...prev, hiddenWidgets: hidden };
    });
  };

  const moveWidget = (columnKey, id, direction) => {
    setDraft((prev) => ({
      ...prev,
      [columnKey]: moveWidgetOrder(prev[columnKey], id, direction),
    }));
  };

  const toggleStat = (statId) => {
    setDraft((prev) => ({
      ...prev,
      stats: { ...prev.stats, [statId]: !prev.stats[statId] },
    }));
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  const handleReset = () => {
    onReset();
    onClose();
  };

  const renderSection = (title, columnKey, ids) => (
    <div className="customizer-section">
      <h3 className="customizer-section__title">{title}</h3>
      <ul className="customizer-list">
        {ids.map((id, index) => {
          const widget = WIDGET_MAP[id];
          if (!widget) return null;
          const isHidden = draft.hiddenWidgets.includes(id);

          return (
            <li
              key={id}
              className={`customizer-item ${isHidden ? 'customizer-item--hidden' : ''}`}
            >
              <div className="customizer-item__info">
                <p className="customizer-item__label">{widget.label}</p>
                <p className="customizer-item__desc">{widget.description}</p>
              </div>

              <div className="customizer-item__actions">
                <button
                  type="button"
                  className="customizer-icon-btn"
                  disabled={index === 0}
                  onClick={() => moveWidget(columnKey, id, -1)}
                  aria-label={`Move ${widget.label} up`}
                  title="Move up"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className="customizer-icon-btn"
                  disabled={index === ids.length - 1}
                  onClick={() => moveWidget(columnKey, id, 1)}
                  aria-label={`Move ${widget.label} down`}
                  title="Move down"
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className={`customizer-vis-btn ${isHidden ? 'customizer-vis-btn--off' : ''}`}
                  onClick={() => toggleWidget(id)}
                  aria-label={`${isHidden ? 'Show' : 'Hide'} ${widget.label}`}
                  aria-pressed={!isHidden}
                  title={isHidden ? 'Show widget' : 'Hide widget'}
                >
                  {isHidden ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div
      className="customizer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Customize dashboard"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="customizer-drawer">
        <div className="customizer-header">
          <div className="customizer-header__title-wrap">
            <span className="customizer-header__icon" aria-hidden="true">
              <SlidersHorizontal size={17} />
            </span>
            <div>
              <h2>Customize Dashboard</h2>
              <p>Show, hide, and reorder widgets for your account.</p>
            </div>
          </div>

          <button
            type="button"
            className="customizer-icon-btn"
            onClick={onClose}
            aria-label="Close customizer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="customizer-body">
          {renderSection('Main Column Widgets', 'mainOrder', draft.mainOrder)}
          {renderSection('Right Panel Widgets', 'asideOrder', draft.asideOrder)}

          <div className="customizer-section">
            <h3 className="customizer-section__title">Visible Productivity Statistics</h3>
            <div className="customizer-stats-grid">
              {DASHBOARD_STAT_OPTIONS.map((option) => {
                const checked = Boolean(draft.stats[option.id]);
                return (
                  <label key={option.id} className="customizer-stat-toggle">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStat(option.id)}
                    />
                    <span>
                      <strong>{option.label}</strong>
                      <small>{option.group}</small>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="customizer-footer">
          <button
            type="button"
            className="customizer-btn customizer-btn--ghost"
            onClick={handleReset}
          >
            <RotateCcw size={14} />
            <span>Reset defaults</span>
          </button>

          <div className="customizer-footer__right">
            <button
              type="button"
              className="customizer-btn customizer-btn--ghost"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="customizer-btn customizer-btn--primary"
              onClick={handleSave}
            >
              Save layout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

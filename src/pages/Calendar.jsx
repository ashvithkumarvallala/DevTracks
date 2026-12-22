import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Target,
  CheckSquare,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import {
  buildCalendarEvents,
  formatCalendarPeriod,
  getMonthGrid,
  getWeekDays,
  shiftCalendarDate,
} from '../utils/calendarHelpers';
import { formatReadableDate, toDateInputValue } from '../utils/dateHelpers';
import CalendarEventModal from '../components/CalendarEventModal';
import './Calendar.css';

const VIEWS = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
];

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
];

export default function Calendar() {
  const {
    data,
    categories,
    goals,
    todayKey,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    addGoal,
    updateGoal,
    deleteGoal,
    updateGoalProgress,
  } = useDevTrack();

  const [view, setView] = useState('month');
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [typeFilter, setTypeFilter] = useState('all'); // all | task | goal
  const [statusFilter, setStatusFilter] = useState('all'); // all | pending | overdue | completed
  const [modalState, setModalState] = useState(null); // { mode, event?, initialDateKey? }

  const categoryOptions = useMemo(() => {
    const names = categories.map((cat) =>
      cat.id === 'dsa' ? 'DSA' : cat.id === 'web-dev' ? 'Web Dev' : cat.id === 'ml' ? 'ML' : cat.name
    );
    return [...new Set([...names, 'General'])];
  }, [categories]);

  // `todayKey` changes at midnight, so overdue status and the highlighted day stay correct
  // when the tab is left open overnight.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date(), [todayKey]);

  const allEvents = useMemo(
    () => buildCalendarEvents({ tasks: data.tasks, goals, now }),
    [data.tasks, goals, now]
  );

  const filteredEvents = useMemo(
    () =>
      allEvents.filter((event) => {
        if (typeFilter !== 'all' && event.entityType !== typeFilter) return false;
        if (statusFilter !== 'all' && event.status !== statusFilter) return false;
        return true;
      }),
    [allEvents, typeFilter, statusFilter]
  );

  const eventsByDate = useMemo(() => {
    const map = new Map();
    filteredEvents.forEach((event) => {
      if (!map.has(event.dateKey)) map.set(event.dateKey, []);
      map.get(event.dateKey).push(event);
    });
    return map;
  }, [filteredEvents]);

  const counts = useMemo(
    () => ({
      total: allEvents.length,
      pending: allEvents.filter((e) => e.status === 'pending').length,
      overdue: allEvents.filter((e) => e.status === 'overdue').length,
      completed: allEvents.filter((e) => e.status === 'completed').length,
    }),
    [allEvents]
  );

  const monthCells = useMemo(() => getMonthGrid(anchorDate, now), [anchorDate, now]);
  const weekDays = useMemo(() => getWeekDays(anchorDate, now), [anchorDate, now]);
  const dayKey = toDateInputValue(anchorDate.toISOString());
  const dayEvents = eventsByDate.get(dayKey) || [];

  const openCreateModal = (dateKey) => {
    setModalState({
      mode: 'create',
      initialDateKey: dateKey || toDateInputValue(anchorDate.toISOString()),
    });
  };

  const openViewModal = (event) => {
    setModalState({ mode: 'view', event });
  };

  const renderEventChip = (event) => (
    <button
      key={event.id}
      type="button"
      className={`cal-event cal-event--${event.status}`}
      onClick={(e) => {
        e.stopPropagation();
        openViewModal(event);
      }}
      title={`${event.entityType === 'goal' ? 'Goal' : 'Task'}: ${event.title} (${event.status})`}
    >
      <span className="cal-event__icon" aria-hidden="true">
        {event.entityType === 'goal' ? <Target size={11} /> : <CheckSquare size={11} />}
      </span>
      <span className="cal-event__title">{event.title}</span>
    </button>
  );

  return (
    <div className="calendar-page">
      {/* Status Summary Row */}
      <section className="cal-summary" aria-label="Schedule overview">
        <div className="cal-summary-card">
          <span className="cal-summary-card__icon cal-summary-card__icon--blue">
            <CalendarIcon size={17} />
          </span>
          <div>
            <p className="cal-summary-card__label">Scheduled items</p>
            <p className="cal-summary-card__value">{counts.total}</p>
          </div>
        </div>
        <div className="cal-summary-card">
          <span className="cal-summary-card__icon cal-summary-card__icon--amber">
            <Clock size={17} />
          </span>
          <div>
            <p className="cal-summary-card__label">Pending</p>
            <p className="cal-summary-card__value">{counts.pending}</p>
          </div>
        </div>
        <div className="cal-summary-card">
          <span className="cal-summary-card__icon cal-summary-card__icon--coral">
            <AlertTriangle size={17} />
          </span>
          <div>
            <p className="cal-summary-card__label">Overdue</p>
            <p className="cal-summary-card__value">{counts.overdue}</p>
          </div>
        </div>
        <div className="cal-summary-card">
          <span className="cal-summary-card__icon cal-summary-card__icon--emerald">
            <CheckCircle2 size={17} />
          </span>
          <div>
            <p className="cal-summary-card__label">Completed</p>
            <p className="cal-summary-card__value">{counts.completed}</p>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="cal-toolbar">
        <div className="cal-nav">
          <div className="cal-nav__arrows">
            <button
              type="button"
              className="cal-icon-btn"
              onClick={() => setAnchorDate((d) => shiftCalendarDate(d, view, -1))}
              aria-label={`Previous ${view}`}
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              className="cal-today-btn"
              onClick={() => setAnchorDate(new Date())}
            >
              Today
            </button>
            <button
              type="button"
              className="cal-icon-btn"
              onClick={() => setAnchorDate((d) => shiftCalendarDate(d, view, 1))}
              aria-label={`Next ${view}`}
            >
              <ChevronRight size={17} />
            </button>
          </div>
          <h2 className="cal-period-title">{formatCalendarPeriod(anchorDate, view)}</h2>
        </div>

        <div className="cal-controls">
          <div className="cal-view-switch" role="tablist" aria-label="Calendar view">
            {VIEWS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={view === item.value}
                className={`cal-view-btn ${view === item.value ? 'cal-view-btn--active' : ''}`}
                onClick={() => setView(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="cal-btn cal-btn--primary"
            onClick={() => openCreateModal()}
          >
            <Plus size={16} strokeWidth={2.4} />
            <span>Schedule item</span>
          </button>
        </div>
      </div>

      {/* Filters + Legend */}
      <div className="cal-subbar">
        <div className="cal-filters">
          <select
            className="cal-filter-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by item type"
          >
            <option value="all">Tasks &amp; Goals</option>
            <option value="task">Tasks only</option>
            <option value="goal">Goals only</option>
          </select>

          <select
            className="cal-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            {STATUS_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="cal-legend" aria-label="Status legend">
          <span className="cal-legend__item">
            <span className="cal-legend__dot cal-legend__dot--pending" /> Pending
          </span>
          <span className="cal-legend__item">
            <span className="cal-legend__dot cal-legend__dot--overdue" /> Overdue
          </span>
          <span className="cal-legend__item">
            <span className="cal-legend__dot cal-legend__dot--completed" /> Completed
          </span>
        </div>
      </div>

      {/* Calendar Views */}
      {view === 'month' && (
        <section className="cal-month-card" aria-label="Monthly calendar">
          <div className="cal-weekdays" aria-hidden="true">
            {WEEKDAY_HEADERS.map((day) => (
              <div key={day} className="cal-weekday">
                {day}
              </div>
            ))}
          </div>

          <div className="cal-month-grid">
            {monthCells.map((cell) => {
              const items = eventsByDate.get(cell.dateKey) || [];
              const overflow = items.length - 3;
              return (
                <div
                  key={cell.dateKey}
                  className={[
                    'cal-cell',
                    !cell.isCurrentMonth ? 'cal-cell--muted' : '',
                    cell.isToday ? 'cal-cell--today' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => openCreateModal(cell.dateKey)}
                >
                  <div className="cal-cell__top">
                    <span className={`cal-day-num ${cell.isToday ? 'cal-day-num--today' : ''}`}>
                      {cell.dayNumber}
                    </span>
                    <button
                      type="button"
                      className="cal-cell__add"
                      onClick={(e) => {
                        e.stopPropagation();
                        openCreateModal(cell.dateKey);
                      }}
                      aria-label={`Schedule item on ${cell.dateKey}`}
                      title="Schedule item"
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <div className="cal-cell__events">
                    {items.slice(0, 3).map(renderEventChip)}
                    {overflow > 0 && (
                      <button
                        type="button"
                        className="cal-overflow-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAnchorDate(cell.date);
                          setView('day');
                        }}
                      >
                        +{overflow} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {view === 'week' && (
        <section className="cal-week-grid" aria-label="Weekly calendar">
          {weekDays.map((day) => {
            const items = eventsByDate.get(day.dateKey) || [];
            return (
              <div
                key={day.dateKey}
                className={`cal-week-col ${day.isToday ? 'cal-week-col--today' : ''}`}
              >
                <div className="cal-week-col__header">
                  <div>
                    <p className="cal-week-col__weekday">{day.weekday}</p>
                    <p className="cal-week-col__date">
                      {day.monthLabel} {day.dayNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="cal-icon-btn cal-icon-btn--sm"
                    onClick={() => openCreateModal(day.dateKey)}
                    aria-label={`Schedule item on ${day.dateKey}`}
                    title="Add item"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div className="cal-week-col__body">
                  {items.length > 0 ? (
                    items.map((event) => (
                      <button
                        key={event.id}
                        type="button"
                        className={`cal-week-card cal-week-card--${event.status}`}
                        onClick={() => openViewModal(event)}
                      >
                        <div className="cal-week-card__top">
                          <span className="cal-week-card__type">
                            {event.entityType === 'goal' ? (
                              <>
                                <Target size={11} /> Goal
                              </>
                            ) : (
                              <>
                                <CheckSquare size={11} /> Task
                              </>
                            )}
                          </span>
                          {event.dueTime && (
                            <span className="cal-week-card__time">{event.dueTime}</span>
                          )}
                        </div>
                        <p className="cal-week-card__title">{event.title}</p>
                        <p className="cal-week-card__meta">
                          {event.entityType === 'goal'
                            ? `${event.current}/${event.target} ${event.unit}`
                            : event.category}
                        </p>
                      </button>
                    ))
                  ) : (
                    <p className="cal-week-empty">No items</p>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {view === 'day' && (
        <section className="cal-agenda-card" aria-label="Daily agenda">
          <div className="cal-agenda-card__header">
            <div>
              <h3>Agenda for {formatReadableDate(anchorDate.toISOString())}</h3>
              <p>
                {dayEvents.length} scheduled {dayEvents.length === 1 ? 'item' : 'items'}
              </p>
            </div>
            <button
              type="button"
              className="cal-btn cal-btn--ghost"
              onClick={() => openCreateModal(dayKey)}
            >
              <Plus size={15} /> Add for this day
            </button>
          </div>

          {dayEvents.length > 0 ? (
            <ul className="cal-agenda-list">
              {dayEvents.map((event) => (
                <li key={event.id}>
                  <button
                    type="button"
                    className={`cal-agenda-item cal-agenda-item--${event.status}`}
                    onClick={() => openViewModal(event)}
                  >
                    <span className={`cal-agenda-item__stripe cal-agenda-item__stripe--${event.status}`} />
                    <div className="cal-agenda-item__body">
                      <div className="cal-agenda-item__top">
                        <span className="cal-agenda-item__title">{event.title}</span>
                        <span className={`cal-pill cal-pill--${event.status}`}>
                          {event.status}
                        </span>
                      </div>
                      <p className="cal-agenda-item__meta">
                        {event.entityType === 'goal'
                          ? `${event.timeframe} Goal · ${event.current}/${event.target} ${event.unit} (${event.percentage}%)`
                          : `${event.category} Task · ${event.priority} priority`}
                        {event.dueTime ? ` · ${event.dueTime}` : ''}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="cal-empty">
              <CalendarIcon size={28} aria-hidden="true" />
              <h4>Nothing scheduled for this day</h4>
              <p>
                Create a task or goal with a scheduled or due date, or add dates to existing items
                on Daily Tasks and Goals.
              </p>
            </div>
          )}
        </section>
      )}

      {modalState && (
        <CalendarEventModal
          mode={modalState.mode}
          event={modalState.event || null}
          initialDateKey={modalState.initialDateKey || dayKey}
          categoryOptions={categoryOptions}
          onClose={() => setModalState(null)}
          onCreateTask={addTask}
          onUpdateTask={updateTask}
          onDeleteTask={deleteTask}
          onToggleTask={toggleTask}
          onCreateGoal={addGoal}
          onUpdateGoal={updateGoal}
          onDeleteGoal={deleteGoal}
          onGoalProgress={updateGoalProgress}
        />
      )}
    </div>
  );
}

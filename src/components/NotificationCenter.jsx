import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  X,
  AlertTriangle,
  Clock,
  Target,
  Settings,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import { getRelativeTime } from '../utils/dateHelpers';
import { getSafeInternalPath } from '../utils/notificationHelpers';
import './NotificationCenter.css';

const TYPE_META = {
  task_overdue: { Icon: AlertTriangle, tone: 'overdue', label: 'Overdue task' },
  task_upcoming: { Icon: Clock, tone: 'upcoming', label: 'Task due soon' },
  goal_overdue: { Icon: AlertTriangle, tone: 'overdue', label: 'Overdue goal' },
  goal_upcoming: { Icon: Target, tone: 'goal', label: 'Goal deadline' },
};

// Reminders accumulate over time; the popover only draws the newest ones to stay fast.
const MAX_VISIBLE_NOTIFICATIONS = 50;

export default function NotificationCenter() {
  const {
    notifications,
    stats,
    notificationPrefs,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearNotifications,
  } = useDevTrack();

  const [isOpen, setIsOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const panelRef = useRef(null);
  const navigate = useNavigate();

  const unreadCount = stats.unreadNotificationCount || 0;
  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  useEffect(() => {
    const handleOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setIsOpen(false);
        setConfirmClear(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setConfirmClear(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleOpenItem = (notification) => {
    if (!notification.isRead) markNotificationRead(notification.id);
    setIsOpen(false);
    setConfirmClear(false);
    navigate(getSafeInternalPath(notification.link));
  };

  return (
    <div className="notif-wrap" ref={panelRef}>
      <button
        type="button"
        className={`header__icon-btn notif-trigger ${isOpen ? 'notif-trigger--open' : ''}`}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setConfirmClear(false);
        }}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="notif-badge" aria-hidden="true">
            {badgeLabel}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notif-popover" role="dialog" aria-label="Notifications">
          <div className="notif-popover__header">
            <div>
              <h2 className="notif-popover__title">Notifications</h2>
              <p className="notif-popover__subtitle">
                {unreadCount > 0
                  ? `${unreadCount} unread`
                  : notificationPrefs.enabled
                    ? 'You’re all caught up'
                    : 'Reminders are paused'}
              </p>
            </div>

            <div className="notif-popover__actions">
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="notif-text-btn"
                  onClick={markAllNotificationsRead}
                  title="Mark all as read"
                >
                  <CheckCheck size={14} />
                  <span>Mark all</span>
                </button>
              )}
              {notifications.length > 0 && !confirmClear && (
                <button
                  type="button"
                  className="notif-icon-btn notif-icon-btn--danger"
                  onClick={() => setConfirmClear(true)}
                  aria-label="Clear all notifications"
                  title="Clear all notifications"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>

          {confirmClear && (
            <div className="notif-confirm" role="alertdialog" aria-label="Confirm clear notifications">
              <span>Clear all {notifications.length} notifications?</span>
              <div className="notif-confirm__actions">
                <button
                  type="button"
                  className="notif-text-btn"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="notif-text-btn notif-text-btn--danger"
                  onClick={() => {
                    clearNotifications();
                    setConfirmClear(false);
                  }}
                >
                  Clear all
                </button>
              </div>
            </div>
          )}

          {notifications.length > 0 ? (
            <>
            <ul className="notif-list">
              {notifications.slice(0, MAX_VISIBLE_NOTIFICATIONS).map((item) => {
                const meta = TYPE_META[item.type] || TYPE_META.task_upcoming;
                const Icon = meta.Icon;
                return (
                  <li
                    key={item.id}
                    className={`notif-item ${item.isRead ? 'notif-item--read' : 'notif-item--unread'}`}
                  >
                    <button
                      type="button"
                      className="notif-item__main"
                      onClick={() => handleOpenItem(item)}
                    >
                      <span
                        className={`notif-item__icon notif-item__icon--${meta.tone}`}
                        aria-hidden="true"
                      >
                        <Icon size={15} />
                      </span>
                      <span className="notif-item__body">
                        <span className="notif-item__title">{item.title}</span>
                        {item.message && (
                          <span className="notif-item__message">{item.message}</span>
                        )}
                        <span className="notif-item__time">
                          {getRelativeTime(item.createdAt)}
                        </span>
                      </span>
                    </button>

                    <div className="notif-item__controls">
                      {!item.isRead && (
                        <button
                          type="button"
                          className="notif-icon-btn"
                          onClick={() => markNotificationRead(item.id)}
                          aria-label={`Mark "${item.title}" as read`}
                          title="Mark as read"
                        >
                          <span className="notif-unread-dot" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        className="notif-icon-btn notif-icon-btn--danger"
                        onClick={() => deleteNotification(item.id)}
                        aria-label={`Dismiss "${item.title}"`}
                        title="Dismiss"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          {notifications.length > MAX_VISIBLE_NOTIFICATIONS && (
            <p className="notif-popover__subtitle" style={{ padding: '8px 16px' }}>
              Showing the newest {MAX_VISIBLE_NOTIFICATIONS} of {notifications.length} reminders.
            </p>
          )}
            </>
          ) : (
            <div className="notif-empty">
              <Bell size={22} aria-hidden="true" />
              <p>No notifications right now.</p>
              <span>
                {notificationPrefs.enabled
                  ? 'Reminders appear when tasks or goals approach or pass their due date.'
                  : 'Enable reminders in Settings to stay on top of deadlines.'}
              </span>
            </div>
          )}

          <div className="notif-popover__footer">
            <Link
              to="/settings"
              className="notif-footer-link"
              onClick={() => {
                setIsOpen(false);
                setConfirmClear(false);
              }}
            >
              <Settings size={14} />
              <span>Notification preferences</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

import { Clock, CheckCircle2, Trophy } from 'lucide-react';
import avatarImg from '../assets/avatar.jpg';

export default function ProfileCard({
  name,
  role,
  overallProgress,
  totalHours,
  completedTopics,
  streak,
  longestStreak = 0,
  lastActive = null,
  showHours = true,
  showCompletedTopics = true,
  showStreak = true,
}) {
  const size = 148;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(100, overallProgress)) / 100);
  const showAnyPill = showHours || showCompletedTopics || showStreak;

  return (
    <section className="profile-card" aria-label="Developer profile summary">
      <div className="profile-card__header">
        <h2 className="profile-card__heading">Profile</h2>
        <span className="profile-card__progress-pill">{overallProgress}% done</span>
      </div>

      <div className="profile-card__avatar-wrap">
        <svg
          className="profile-card__ring"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`Overall learning progress: ${overallProgress}%`}
        >
          <circle
            className="profile-card__ring-track"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <circle
            className="profile-card__ring-fill"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="profile-card__photo-frame">
          <img
            src={avatarImg}
            alt={`${name}'s profile portrait`}
            className="profile-card__photo"
          />
        </div>
      </div>

      <div className="profile-card__identity">
        <p className="profile-card__name">{name}</p>
        <p className="profile-card__role">{role}</p>
      </div>

      {showAnyPill && (
        <div className="profile-card__pills">
          {showHours && (
            <div className="profile-pill" title="Total completed learning hours">
              <span className="profile-pill__icon profile-pill__icon--blue">
                <Clock size={12} strokeWidth={2.5} />
              </span>
              <span className="profile-pill__value">{totalHours}h</span>
            </div>
          )}

          {showCompletedTopics && (
            <div className="profile-pill" title="Completed learning topics">
              <span className="profile-pill__icon profile-pill__icon--coral">
                <CheckCircle2 size={12} strokeWidth={2.5} />
              </span>
              <span className="profile-pill__value">{completedTopics}</span>
            </div>
          )}

          {showStreak && (
            <div
              className="profile-pill"
              title={`Current activity streak: ${streak} ${streak === 1 ? 'day' : 'days'}. Longest: ${longestStreak} ${longestStreak === 1 ? 'day' : 'days'}.`}
            >
              <span className="profile-pill__icon profile-pill__icon--amber">
                <Trophy size={12} strokeWidth={2.5} />
              </span>
              <span className="profile-pill__value">{streak}d</span>
            </div>
          )}
        </div>
      )}

      <p className="profile-card__streak-note">
        {lastActive
          ? `Best streak ${longestStreak}d · Last active ${lastActive}`
          : 'Complete a topic or task to start a streak'}
      </p>
    </section>
  );
}

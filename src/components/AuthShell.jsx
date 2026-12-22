import { Code2, BookOpen, CheckSquare, Flame } from 'lucide-react';
import './Auth.css';

const HIGHLIGHTS = [
  { Icon: BookOpen, text: 'Track topics across your learning areas' },
  { Icon: CheckSquare, text: 'Plan daily tasks by priority' },
  { Icon: Flame, text: 'Set goals and keep your streak going' },
];

function Brand() {
  return (
    <div className="auth-brand">
      <span className="auth-brand__mark" aria-hidden="true">
        <Code2 size={20} strokeWidth={2.4} />
      </span>
      <span className="auth-brand__text">
        Dev<span>Track</span>
      </span>
    </div>
  );
}

// Shared frame for the login, signup and configuration screens.
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <section className="auth-aside" aria-label="About DevTrack">
        <Brand />
        <div className="auth-aside__body">
          <p className="auth-aside__headline">
            Your learning, tasks and goals in one place.
          </p>
          <p className="auth-aside__copy">
            DevTrack shows what you studied, what you planned and how consistent you have been.
          </p>
          <ul className="auth-aside__list">
            {HIGHLIGHTS.map(({ Icon, text }) => (
              <li key={text} className="auth-aside__item">
                <span className="auth-aside__icon" aria-hidden="true">
                  <Icon size={16} strokeWidth={2.2} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <main className="auth-main">
        <div className="auth-mobile-brand">
          <Brand />
        </div>

        <div className="auth-card">
          <header className="auth-card__header">
            <h1 className="auth-card__title">{title}</h1>
            {subtitle && <p className="auth-card__subtitle">{subtitle}</p>}
          </header>

          {children}

          {footer && <p className="auth-card__footer">{footer}</p>}
        </div>
      </main>
    </div>
  );
}

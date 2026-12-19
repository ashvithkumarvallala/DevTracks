import { Link } from 'react-router-dom';
import ProgressBar from './ProgressBar';

const DISPLAY_LABELS = {
  python: 'Python',
  'web-dev': 'Web Dev',
  java: 'Java',
  dsa: 'DSA',
  ml: 'ML',
};

export default function LearningAreasPanel({ categories }) {
  return (
    <section className="side-section side-section--areas" aria-label="Learning areas progress">
      <div className="side-section__header side-section__header--stack">
        <h2 className="side-section__title">Developed areas</h2>
        <p className="side-section__subtitle">
          Progress across your core technical tracks
        </p>
      </div>

      <ul className="areas-list">
        {categories.map((category) => (
          <li key={category.id}>
            <Link to="/learning" className="areas-list__item">
              <span className="areas-list__name" title={category.name}>
                {DISPLAY_LABELS[category.id] || category.name}
              </span>
              <div className="areas-list__bar">
                <ProgressBar
                  value={category.percentage}
                  color={category.color}
                  height={8}
                  label={`${category.name} progress`}
                />
              </div>
              <span className="areas-list__pct">{category.percentage}%</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

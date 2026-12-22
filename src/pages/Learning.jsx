import { useState } from 'react';
import {
  Plus,
  Check,
  Pencil,
  Trash2,
  X,
  FolderPlus,
  BookOpen,
  Clock,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import { useSearch } from '../hooks/useSearch';
import { CATEGORY_COLORS, MAX_CATEGORY_NAME_LENGTH, MAX_TITLE_LENGTH } from '../utils/constants';
import ProgressBar from '../components/ProgressBar';
import './Learning.css';

function TopicRow({ topic, color, onToggle, onUpdate, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(topic.title);
  const [error, setError] = useState('');

  const handleStartEdit = () => {
    setDraftTitle(topic.title);
    setError('');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraftTitle(topic.title);
    setError('');
    setIsEditing(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const result = onUpdate(topic.id, { title: draftTitle });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    setIsEditing(false);
  };

  return (
    <li className={`topic-item ${topic.completed ? 'topic-item--completed' : ''}`}>
      {isEditing ? (
        <form className="topic-edit-form" onSubmit={handleSave}>
          <div className="topic-edit-form__row">
            <input
              type="text"
              className={`learning-input ${error ? 'learning-input--error' : ''}`}
              value={draftTitle}
              onChange={(e) => {
                setDraftTitle(e.target.value);
                if (error) setError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') handleCancelEdit();
              }}
              maxLength={MAX_TITLE_LENGTH}
              aria-label="Edit topic name"
              autoFocus
            />
            <button
              type="submit"
              className="topic-icon-btn topic-icon-btn--save"
              aria-label="Save topic name"
              title="Save"
            >
              <Check size={15} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              className="topic-icon-btn"
              onClick={handleCancelEdit}
              aria-label="Cancel editing topic"
              title="Cancel"
            >
              <X size={15} />
            </button>
          </div>
          {error && <p className="learning-error">{error}</p>}
        </form>
      ) : (
        <div className="topic-item__main">
          <button
            type="button"
            className={`topic-item__check ${topic.completed ? 'topic-item__check--done' : ''}`}
            style={
              topic.completed
                ? { backgroundColor: color, borderColor: color }
                : undefined
            }
            onClick={() => onToggle(topic.id)}
            aria-label={
              topic.completed
                ? `Mark "${topic.title}" as pending`
                : `Mark "${topic.title}" as completed`
            }
            aria-pressed={topic.completed}
          >
            {topic.completed && <Check size={12} strokeWidth={3} />}
          </button>

          <span className="topic-item__title">{topic.title}</span>

          <span className="topic-item__hours" title="Estimated hours">
            <Clock size={11} aria-hidden="true" />
            {topic.hours}h
          </span>

          <div className="topic-item__actions">
            <button
              type="button"
              className="topic-icon-btn"
              onClick={handleStartEdit}
              aria-label={`Edit "${topic.title}"`}
              title="Edit topic"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              className="topic-icon-btn topic-icon-btn--danger"
              onClick={() => onDelete(topic.id)}
              aria-label={`Delete "${topic.title}"`}
              title="Delete topic"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function CategoryCard({ category, searchQuery, onAddTopic, onToggleTopic, onUpdateTopic, onDeleteTopic }) {
  const [newTitle, setNewTitle] = useState('');
  const [newHours, setNewHours] = useState('2');
  const [error, setError] = useState('');

  const query = searchQuery.trim().toLowerCase();
  const visibleTopics = query
    ? category.topics.filter(
        (t) =>
          t.title.toLowerCase().includes(query) ||
          category.name.toLowerCase().includes(query)
      )
    : category.topics;

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = onAddTopic({
      categoryId: category.id,
      title: newTitle,
      hours: Number(newHours) || 1,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNewTitle('');
    setNewHours('2');
    setError('');
  };

  return (
    <article className="category-card" aria-label={category.name}>
      <div className="category-card__header">
        <div className="category-card__title-group">
          <span
            className="category-card__badge"
            style={{ backgroundColor: `${category.color}1a`, color: category.color }}
          >
            {category.shortLabel}
          </span>
          <div className="category-card__meta">
            <h3 className="category-card__name">{category.name}</h3>
            <p className="category-card__counts">
              {category.completed} of {category.total} topics completed · {category.hoursDone}h done
            </p>
          </div>
        </div>
        <span
          className="category-card__pct"
          style={{ color: category.color, backgroundColor: `${category.color}14` }}
        >
          {category.percentage}%
        </span>
      </div>

      <ProgressBar
        value={category.percentage}
        color={category.color}
        height={8}
        label={`${category.name} completion`}
      />

      {visibleTopics.length > 0 ? (
        <ul className="topic-list">
          {visibleTopics.map((topic) => (
            <TopicRow
              key={topic.id}
              topic={topic}
              color={category.color}
              onToggle={onToggleTopic}
              onUpdate={onUpdateTopic}
              onDelete={onDeleteTopic}
            />
          ))}
        </ul>
      ) : (
        <div className="category-empty">
          <BookOpen size={18} aria-hidden="true" />
          <p>
            {query
              ? 'No matching topics in this track.'
              : 'No topics yet. Add your first topic below.'}
          </p>
        </div>
      )}

      <form className="add-topic-form" onSubmit={handleSubmit} noValidate>
        <div className="add-topic-form__row">
          <input
            type="text"
            className={`learning-input ${error ? 'learning-input--error' : ''}`}
            placeholder={`Add a ${category.name} topic...`}
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              if (error) setError('');
            }}
            maxLength={MAX_TITLE_LENGTH}
            aria-label={`New topic name for ${category.name}`}
          />
          <input
            type="number"
            min="0.5"
            max="200"
            step="0.5"
            className="learning-input add-topic-form__hours"
            value={newHours}
            onChange={(e) => setNewHours(e.target.value)}
            aria-label="Estimated hours"
            title="Estimated hours"
          />
          <button
            type="submit"
            className="learning-btn learning-btn--primary"
            style={{ backgroundColor: category.color }}
          >
            <Plus size={16} strokeWidth={2.4} />
            <span>Add</span>
          </button>
        </div>
        {error && <p className="learning-error">{error}</p>}
      </form>
    </article>
  );
}

export default function Learning() {
  const {
    stats,
    addCategory,
    addTopic,
    updateTopic,
    deleteTopic,
    toggleTopic,
  } = useDevTrack();
  const { searchQuery, setSearchQuery } = useSearch();

  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categoryColor, setCategoryColor] = useState(CATEGORY_COLORS[0]);
  const [categoryError, setCategoryError] = useState('');

  const handleAddCategory = (e) => {
    e.preventDefault();
    const result = addCategory({ name: categoryName, color: categoryColor });
    if (!result.ok) {
      setCategoryError(result.error);
      return;
    }
    setCategoryName('');
    setCategoryColor(CATEGORY_COLORS[(stats.categoryProgress.length + 1) % CATEGORY_COLORS.length]);
    setCategoryError('');
    setShowAddCategory(false);
    setSelectedCategoryId(result.category.id);
  };

  const query = searchQuery.trim().toLowerCase();
  const visibleCategories = stats.categoryProgress.filter((cat) => {
    const matchesTab =
      selectedCategoryId === 'all' ||
      cat.id === selectedCategoryId ||
      // The selected category was not saved and has been rolled back: show everything.
      !stats.categoryProgress.some((c) => c.id === selectedCategoryId);
    if (!matchesTab) return false;
    if (!query) return true;
    return (
      cat.name.toLowerCase().includes(query) ||
      cat.topics.some((t) => t.title.toLowerCase().includes(query))
    );
  });

  return (
    <div className="learning-page">
      {/* Top Overview Strip */}
      <section className="learning-summary" aria-label="Overall learning summary">
        <div className="learning-summary__progress">
          <div className="learning-summary__top">
            <div>
              <h2 className="learning-summary__title">Overall Curriculum Progress</h2>
              <p className="learning-summary__subtitle">
                {stats.completedTopics} completed · {stats.pendingTopics} pending across{' '}
                {stats.categoryProgress.length} tracks
              </p>
            </div>
            <span className="learning-summary__pct">{stats.overallProgress}%</span>
          </div>
          <ProgressBar
            value={stats.overallProgress}
            color="var(--accent-blue)"
            height={10}
            label="Overall curriculum progress"
          />
        </div>

        <div className="learning-summary__metrics">
          <div className="learning-metric">
            <span className="learning-metric__label">Tracks</span>
            <span className="learning-metric__value">{stats.categoryProgress.length}</span>
          </div>
          <div className="learning-metric">
            <span className="learning-metric__label">Completed</span>
            <span className="learning-metric__value">{stats.completedTopics}</span>
          </div>
          <div className="learning-metric">
            <span className="learning-metric__label">Hours Done</span>
            <span className="learning-metric__value">{stats.totalHours}h</span>
          </div>
        </div>
      </section>

      {/* Filter Pills + Add Category Action */}
      <div className="learning-toolbar">
        <div className="learning-filters" role="tablist" aria-label="Filter by category">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategoryId === 'all'}
            className={`filter-pill ${selectedCategoryId === 'all' ? 'filter-pill--active' : ''}`}
            onClick={() => setSelectedCategoryId('all')}
          >
            All Tracks
            <span className="filter-pill__count">{stats.totalTopics}</span>
          </button>

          {stats.categoryProgress.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCategoryId === cat.id}
              className={`filter-pill ${selectedCategoryId === cat.id ? 'filter-pill--active' : ''}`}
              onClick={() => setSelectedCategoryId(cat.id)}
            >
              <span
                className="filter-pill__dot"
                style={{ backgroundColor: cat.color }}
                aria-hidden="true"
              />
              <span>{cat.id === 'dsa' ? 'DSA' : cat.name}</span>
              <span className="filter-pill__count">
                {cat.completed}/{cat.total}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="learning-btn learning-btn--dark"
          onClick={() => {
            setShowAddCategory((prev) => !prev);
            setCategoryError('');
          }}
        >
          {showAddCategory ? <X size={16} /> : <FolderPlus size={16} />}
          <span>{showAddCategory ? 'Close' : 'New Category'}</span>
        </button>
      </div>

      {/* Add Category Panel */}
      {showAddCategory && (
        <form className="new-category-card" onSubmit={handleAddCategory} noValidate>
          <div className="new-category-card__header">
            <h3>Create a new learning category</h3>
            <p>Track a new language, framework, or technical skill.</p>
          </div>

          <div className="new-category-card__fields">
            <div className="new-category-card__field">
              <label htmlFor="category-name" className="learning-label">
                Category name
              </label>
              <input
                id="category-name"
                type="text"
                maxLength={MAX_CATEGORY_NAME_LENGTH}
                className={`learning-input ${categoryError ? 'learning-input--error' : ''}`}
                placeholder="e.g., System Design, Docker, TypeScript"
                value={categoryName}
                onChange={(e) => {
                  setCategoryName(e.target.value);
                  if (categoryError) setCategoryError('');
                }}
                autoFocus
              />
              {categoryError && <p className="learning-error">{categoryError}</p>}
            </div>

            <div className="new-category-card__field">
              <span className="learning-label">Accent color</span>
              <div className="color-swatches" role="radiogroup" aria-label="Category color">
                {CATEGORY_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    role="radio"
                    aria-checked={categoryColor === hex}
                    aria-label={`Select color ${hex}`}
                    className={`color-swatch ${categoryColor === hex ? 'color-swatch--active' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => setCategoryColor(hex)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="new-category-card__actions">
            <button
              type="button"
              className="learning-btn learning-btn--ghost"
              onClick={() => {
                setShowAddCategory(false);
                setCategoryError('');
              }}
            >
              Cancel
            </button>
            <button type="submit" className="learning-btn learning-btn--primary">
              <Plus size={16} />
              <span>Create Category</span>
            </button>
          </div>
        </form>
      )}

      {/* Categories Grid */}
      {visibleCategories.length > 0 ? (
        <div className="categories-grid">
          {visibleCategories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              searchQuery={searchQuery}
              onAddTopic={addTopic}
              onToggleTopic={toggleTopic}
              onUpdateTopic={updateTopic}
              onDeleteTopic={deleteTopic}
            />
          ))}
        </div>
      ) : (
        <div className="learning-empty-global">
          <BookOpen size={28} aria-hidden="true" />
          <h3>No matching tracks or topics</h3>
          <p>Try a different search keyword or reset your filter.</p>
          <button
            type="button"
            className="learning-btn learning-btn--ghost"
            onClick={() => {
              setSelectedCategoryId('all');
              setSearchQuery('');
            }}
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}

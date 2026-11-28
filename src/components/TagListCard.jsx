import { useState } from 'react';
import {
  CheckIcon,
  CloseIcon,
  CodeIcon,
  EditIcon,
  PlusIcon,
  SparklesIcon,
} from './Icons.jsx';
import './TagListCard.css';

/**
 * Reusable tag/chip manager used for both Interests and Skills.
 * Supports adding, inline editing, and removing tags, both on the profile page and inside the edit modal.
 */
function TagListCard({
  title,
  subtitle,
  items,
  onChange,
  variant = 'interests',
  placeholder = 'Add item...',
  emptyText = 'No items added yet.',
  compact = false,
}) {
  const [newTag, setNewTag] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingValue, setEditingValue] = useState('');
  const [error, setError] = useState('');

  const HeaderIcon = variant === 'skills' ? CodeIcon : SparklesIcon;

  function hasDuplicate(candidate, ignoreIndex = -1) {
    const normalized = candidate.toLowerCase();
    return items.some(
      (item, idx) => idx !== ignoreIndex && item.toLowerCase() === normalized
    );
  }

  function handleAddTag(event) {
    if (event) {
      event.preventDefault();
    }

    const trimmed = newTag.trim();
    if (!trimmed) {
      setError('Please enter a value before adding.');
      return;
    }

    if (hasDuplicate(trimmed)) {
      setError(`"${trimmed}" is already added.`);
      return;
    }

    onChange([...items, trimmed]);
    setNewTag('');
    setError('');
  }

  function startEdit(index) {
    setEditingIndex(index);
    setEditingValue(items[index]);
    setError('');
  }

  function cancelEdit() {
    setEditingIndex(null);
    setEditingValue('');
    setError('');
  }

  function saveEdit(index) {
    const trimmed = editingValue.trim();
    if (!trimmed) {
      setError('Tag cannot be empty.');
      return;
    }

    if (hasDuplicate(trimmed, index)) {
      setError(`"${trimmed}" is already in the list.`);
      return;
    }

    const updated = items.map((item, idx) => (idx === index ? trimmed : item));
    onChange(updated);
    setEditingIndex(null);
    setEditingValue('');
    setError('');
  }

  function handleRemoveTag(index) {
    const updated = items.filter((_, idx) => idx !== index);
    onChange(updated);
    if (editingIndex === index) {
      cancelEdit();
    }
    setError('');
  }

  return (
    <section
      className={compact ? 'tag-section-compact' : 'profile-card'}
      aria-label={title}
    >
      {!compact && (
        <div className="profile-card-header">
          <div className="tag-header-title-row">
            <span className={`tag-header-icon is-${variant}`} aria-hidden="true">
              <HeaderIcon size={18} />
            </span>
            <div>
              <h3 className="profile-card-title">{title}</h3>
              {subtitle && <p className="profile-card-subtitle">{subtitle}</p>}
            </div>
          </div>
          <span className="tag-count-badge">{items.length}</span>
        </div>
      )}

      <div className={`tag-chip-list ${items.length === 0 ? 'is-empty' : ''}`}>
        {items.length === 0 ? (
          <p className="tag-empty-text">{emptyText}</p>
        ) : (
          items.map((item, index) =>
            editingIndex === index ? (
              <div key={`${item}-${index}`} className="tag-edit-inline">
                <input
                  type="text"
                  value={editingValue}
                  onChange={(e) => setEditingValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      saveEdit(index);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      cancelEdit();
                    }
                  }}
                  className="tag-edit-input"
                  aria-label={`Edit ${item}`}
                  autoFocus
                />
                <button
                  type="button"
                  className="tag-inline-action is-save"
                  onClick={() => saveEdit(index)}
                  aria-label={`Save ${item}`}
                  title="Save"
                >
                  <CheckIcon size={14} />
                </button>
                <button
                  type="button"
                  className="tag-inline-action is-cancel"
                  onClick={cancelEdit}
                  aria-label="Cancel edit"
                  title="Cancel"
                >
                  <CloseIcon size={14} />
                </button>
              </div>
            ) : (
              <span key={`${item}-${index}`} className={`tag-chip is-${variant}`}>
                <span className="tag-chip-label">{item}</span>
                <button
                  type="button"
                  className="tag-chip-btn"
                  onClick={() => startEdit(index)}
                  aria-label={`Edit ${item}`}
                  title={`Edit ${item}`}
                >
                  <EditIcon size={12} />
                </button>
                <button
                  type="button"
                  className="tag-chip-btn is-remove"
                  onClick={() => handleRemoveTag(index)}
                  aria-label={`Remove ${item}`}
                  title={`Remove ${item}`}
                >
                  <CloseIcon size={12} />
                </button>
              </span>
            )
          )
        )}
      </div>

      <div className="tag-add-row">
        <input
          type="text"
          value={newTag}
          onChange={(e) => {
            setNewTag(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddTag();
            }
          }}
          placeholder={placeholder}
          className="tag-add-input"
          aria-label={placeholder}
        />
        <button
          type="button"
          className="tag-add-btn"
          onClick={handleAddTag}
        >
          <PlusIcon size={15} />
          <span>Add</span>
        </button>
      </div>

      {error && (
        <p className="tag-error-text" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

export default TagListCard;

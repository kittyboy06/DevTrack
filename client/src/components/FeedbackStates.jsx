import { useEffect } from 'react';
import { CloseIcon } from './Icons.jsx';

export function LoadingState({ message = 'Loading workspace data...' }) {
  return (
    <div className="dt-card dt-state" role="status" aria-live="polite">
      <div className="dt-spinner" aria-hidden="true" />
      <span className="dt-muted">{message}</span>
    </div>
  );
}

export function ErrorBanner({ error, onRetry }) {
  if (!error) {
    return null;
  }
  const message = typeof error === 'string' ? error : error.message;
  const details = typeof error === 'object' && Array.isArray(error.details) ? error.details : null;

  return (
    <div className="dt-error-banner" role="alert">
      <div>
        <div className="dt-error-title">{message}</div>
        {details && details.length > 0 && (
          <ul className="dt-error-list">
            {details.map((item, idx) => (
              <li key={idx}>
                {item.field ? `${item.field}: ` : ''}
                {item.message}
              </li>
            ))}
          </ul>
        )}
      </div>
      {onRetry && (
        <button type="button" className="dt-btn dt-btn-secondary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="dt-card dt-empty">
      <h3 className="dt-empty-title">{title}</h3>
      {description && <p className="dt-empty-desc">{description}</p>}
      {actionLabel && onAction && (
        <button type="button" className="dt-btn dt-btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Modal({ open, title, onClose, children }) {
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="dt-modal-backdrop" onMouseDown={onClose} role="presentation">
      <div
        className="dt-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="dt-modal-head">
          <h2 className="dt-modal-title">{title}</h2>
          <button
            type="button"
            className="dt-icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="dt-modal-body">{children}</div>
      </div>
    </div>
  );
}

import { AlertTriangle, RefreshCw } from 'lucide-react';

export const ErrorBanner = ({ message, onRetry }) => {
  if (!message) return null;
  return (
    <div
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '11px 16px',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: 'var(--danger-bg)',
        color: 'var(--danger-text)',
        border: '1px solid #fecaca',
        fontSize: '0.875rem',
        marginBottom: 16,
        fontWeight: 500,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
        <AlertTriangle size={16} style={{ flexShrink: 0 }} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-sm btn-secondary" style={{ flexShrink: 0 }}>
          <RefreshCw size={13} /> Retry
        </button>
      )}
    </div>
  );
};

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
        padding: '12px 16px',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--danger-bg)',
        color: 'var(--danger-text)',
        border: '1px solid #fecaca',
        fontSize: '0.875rem',
        marginBottom: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <AlertTriangle size={18} style={{ flexShrink: 0 }} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-sm btn-secondary">
          <RefreshCw size={14} />
          Retry
        </button>
      )}
    </div>
  );
};

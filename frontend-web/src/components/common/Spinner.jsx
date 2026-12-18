import { Loader2 } from 'lucide-react';

export const Spinner = ({ size = 26, label = 'Loading...' }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      padding: '48px 16px',
      color: 'var(--text-muted)',
    }}
    role="status"
    aria-label={label}
  >
    <Loader2 size={size} className="spin" color="var(--primary)" strokeWidth={2} />
    {label && (
      <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', letterSpacing: '-0.01em' }}>
        {label}
      </span>
    )}
  </div>
);

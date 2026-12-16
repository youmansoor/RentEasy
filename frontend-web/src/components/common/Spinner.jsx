import { Loader2 } from 'lucide-react';

export const Spinner = ({ size = 24, label = 'Loading...' }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      padding: '32px 16px',
      color: 'var(--text-muted)',
    }}
    role="status"
  >
    <Loader2 size={size} className="spin" />
    {label && <span style={{ fontSize: '0.875rem' }}>{label}</span>}
  </div>
);

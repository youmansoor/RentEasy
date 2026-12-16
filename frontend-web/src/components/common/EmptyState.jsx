import { Inbox } from 'lucide-react';

export const EmptyState = ({ icon: Icon = Inbox, title = 'Nothing here yet', description, action }) => (
  <div
    className="card"
    style={{
      padding: '44px 24px',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 10,
    }}
  >
    <div
      style={{
        width: 48,
        height: 48,
        borderRadius: 12,
        background: 'var(--bg-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
      }}
    >
      <Icon size={22} />
    </div>
    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{title}</h3>
    {description && (
      <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: 420 }}>{description}</p>
    )}
    {action && <div style={{ marginTop: 8 }}>{action}</div>}
  </div>
);

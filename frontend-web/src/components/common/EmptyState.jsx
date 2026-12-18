import { Inbox } from 'lucide-react';

export const EmptyState = ({ icon: Icon = Inbox, title = 'Nothing here yet', description, action }) => (
  <div
    className="card"
    style={{
      padding: '56px 32px',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 12,
    }}
  >
    <div
      style={{
        width: 60,
        height: 60,
        borderRadius: 16,
        background: 'linear-gradient(135deg, var(--bg-subtle) 0%, var(--bg-muted) 100%)',
        border: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
      }}
    >
      <Icon size={26} strokeWidth={1.5} />
    </div>
    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>{title}</h3>
    {description && (
      <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: 400, lineHeight: 1.6 }}>
        {description}
      </p>
    )}
    {action && <div style={{ marginTop: 12 }}>{action}</div>}
  </div>
);

export const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'var(--primary)' }) => (
  <div className="card card-padded" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
    <div>
      <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
        {title}
      </p>
      <p style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: 6, color: 'var(--text-primary)' }}>{value}</p>
      {subtitle && <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>{subtitle}</p>}
    </div>
    {Icon && (
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 10,
          backgroundColor: 'var(--bg-subtle)',
          color: accent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={20} />
      </div>
    )}
  </div>
);

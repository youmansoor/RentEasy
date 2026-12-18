export const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'var(--primary)' }) => (
  <div className="card card-padded card-interactive" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 14 }}>
    <div>
      <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        {title}
      </p>
      <p style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: 8, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>
        {value}
      </p>
      {subtitle && <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 6 }}>{subtitle}</p>}
    </div>
    {Icon && (
      <div
        style={{
          width: 46,
          height: 46,
          borderRadius: 12,
          backgroundColor: 'var(--bg-subtle)',
          color: accent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={21} />
      </div>
    )}
  </div>
);

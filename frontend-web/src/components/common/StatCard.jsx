export const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'var(--primary)', trend }) => (
  <div
    className="card card-padded"
    style={{
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 14,
      borderLeft: `3px solid ${accent}`,
      transition: 'box-shadow 0.2s ease, transform 0.2s ease',
    }}
  >
    <div style={{ flex: 1, minWidth: 0 }}>
      <p
        style={{
          fontSize: '0.7rem',
          fontWeight: 700,
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          marginBottom: 10,
        }}
      >
        {title}
      </p>
      <p
        style={{
          fontSize: '1.8rem',
          fontWeight: 800,
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-display)',
          letterSpacing: '-0.03em',
          lineHeight: 1.1,
        }}
      >
        {value}
      </p>
      {subtitle && (
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 8 }}>{subtitle}</p>
      )}
      {trend && (
        <p
          style={{
            fontSize: '0.75rem',
            fontWeight: 600,
            marginTop: 6,
            color: trend.up ? 'var(--success)' : 'var(--danger)',
          }}
        >
          {trend.up ? '↑' : '↓'} {trend.label}
        </p>
      )}
    </div>
    {Icon && (
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          backgroundColor: `${accent}18`,
          border: `1px solid ${accent}28`,
          color: accent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={20} strokeWidth={1.8} />
      </div>
    )}
  </div>
);

import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Layers,
  CreditCard,
  FileSpreadsheet,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { usePlatformAuth } from '../context/PlatformAuthContext';

export const PlatformLayout = () => {
  const { platformUser, platformLogout } = usePlatformAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { label: 'Overview', to: '/platform', icon: LayoutDashboard, end: true },
    { label: 'Tenants', to: '/platform/tenants', icon: Building2 },
    { label: 'SaaS Plans', to: '/platform/plans', icon: Layers },
    { label: 'Subscriptions', to: '/platform/subscriptions', icon: CreditCard },
    { label: 'Invoices', to: '/platform/invoices', icon: FileSpreadsheet },
  ];

  return (
    <div className="dashboard-shell">
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`dashboard-sidebar platform-theme ${sidebarOpen ? 'open' : ''}`}>
        {/* Logo */}
        <div
          style={{
            padding: '18px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'linear-gradient(135deg, var(--brand-volt) 0%, #a3e635 100%)',
                color: 'var(--brand-dark)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={18} strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#fff', fontSize: '0.95rem', letterSpacing: '-0.02em' }}>
                RentEasy
              </div>
              <div style={{ fontSize: '0.68rem', color: '#5a6a7e', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Control Panel
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            style={{ color: '#8899aa' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav style={{ padding: '12px 10px', flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div className="sidebar-section-label">Navigation</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div
          style={{
            padding: '12px 10px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <Link
            to="/"
            className="sidebar-nav-link"
            style={{ fontSize: '0.8125rem', color: '#5a6a7e' }}
          >
            <ExternalLink size={15} />
            <span>Public Portal</span>
          </Link>
          <button
            type="button"
            className="sidebar-nav-link"
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#ef4444', width: '100%', textAlign: 'left' }}
            onClick={() => {
              platformLogout();
              navigate('/platform/login');
            }}
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        {/* Topbar */}
        <header className="dashboard-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open platform menu"
            >
              <Menu size={20} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 7,
                  background: 'var(--platform-sidebar)',
                  color: 'var(--brand-volt)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ShieldCheck size={14} />
              </div>
              <span className="truncate" style={{ fontWeight: 700, fontSize: '0.9rem', letterSpacing: '-0.01em' }}>
                Platform Administration
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                borderRadius: 999,
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: 'var(--platform-sidebar)',
                  color: 'var(--brand-volt)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                }}
              >
                {platformUser?.fullName?.[0]?.toUpperCase() || 'A'}
              </div>
              <span className="hide-sm" style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                {platformUser?.fullName}
              </span>
              <span
                style={{
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  background: 'var(--info-bg)',
                  color: 'var(--info-text)',
                  padding: '2px 6px',
                  borderRadius: 999,
                }}
              >
                {platformUser?.role}
              </span>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

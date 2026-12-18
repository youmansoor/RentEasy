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
    { label: 'Platform Overview', to: '/platform', icon: LayoutDashboard, end: true },
    { label: 'Tenants', to: '/platform/tenants', icon: Building2 },
    { label: 'SaaS Plans', to: '/platform/plans', icon: Layers },
    { label: 'Subscriptions', to: '/platform/subscriptions', icon: CreditCard },
    { label: 'Platform Invoices', to: '/platform/invoices', icon: FileSpreadsheet },
  ];

  return (
    <div className="dashboard-shell">
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`dashboard-sidebar platform-theme ${sidebarOpen ? 'open' : ''}`}>
        <div style={{ padding: '20px 16px', borderBottom: '1px solid var(--brand-dark-2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'var(--brand-volt)',
                color: 'var(--brand-dark)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#fff', fontSize: '0.98rem' }}>RentEasy Control</div>
              <div style={{ fontSize: '0.72rem', color: '#9aa3b2' }}>Platform Super Admin</div>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm mobile-menu-btn" onClick={() => setSidebarOpen(false)}>
            <X size={18} color="#fff" />
          </button>
        </div>

        <nav style={{ padding: 12, flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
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
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div style={{ padding: 12, borderTop: '1px solid #1e293b', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Link
            to="/"
            className="sidebar-nav-link"
            style={{ border: '1px solid #334155', justifyContent: 'center' }}
          >
            <ExternalLink size={14} /> Public Portal
          </Link>
          <button
            type="button"
            className="sidebar-nav-link"
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#fca5a5' }}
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
        <header className="dashboard-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open platform menu"
            >
              <Menu size={20} />
            </button>
            <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Platform Administration</span>
          </div>

          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {platformUser?.fullName} • <strong style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>{platformUser?.role}</strong>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

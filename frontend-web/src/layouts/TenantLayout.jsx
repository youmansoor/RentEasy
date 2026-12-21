import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  Tags,
  MapPin,
  CalendarCheck,
  CreditCard,
  Users,
  UserCog,
  MessageSquare,
  BarChart3,
  Crown,
  Settings,
  FileText,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TenantProvider, useTenant } from '../context/TenantContext';
import { resolveAssetUrl } from '../utils/formatters';
import { Spinner } from '../components/common/Spinner';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Badge } from '../components/common/Badge';

const TenantAdminShell = () => {
  const { tenantSlug } = useParams();
  const { tenant, userRole, loading, error, reloadTenant } = useTenant();
  const { user, adminMemberships, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdminOrOwner = ['owner', 'admin'].includes(userRole);

  const operationsNav = [
    { label: 'Dashboard', to: `/admin/${tenantSlug}`, icon: LayoutDashboard, end: true },
    { label: 'Vehicles', to: `/admin/${tenantSlug}/vehicles`, icon: Car },
    { label: 'Categories', to: `/admin/${tenantSlug}/categories`, icon: Tags },
    { label: 'Branches', to: `/admin/${tenantSlug}/branches`, icon: MapPin },
    { label: 'Bookings', to: `/admin/${tenantSlug}/bookings`, icon: CalendarCheck },
    { label: 'Payments', to: `/admin/${tenantSlug}/payments`, icon: CreditCard },
    { label: 'Customers', to: `/admin/${tenantSlug}/customers`, icon: Users },
    { label: 'Reviews', to: `/admin/${tenantSlug}/reviews`, icon: MessageSquare },
  ];

  const adminNav = [
    { label: 'Staff & Roles', to: `/admin/${tenantSlug}/staff`, icon: UserCog },
    { label: 'Reports', to: `/admin/${tenantSlug}/reports`, icon: BarChart3 },
    { label: 'Subscription', to: `/admin/${tenantSlug}/subscription`, icon: Crown },
    { label: 'Business Profile', to: `/admin/${tenantSlug}/profile`, icon: Settings },
    { label: 'Audit Logs', to: `/admin/${tenantSlug}/audit-logs`, icon: FileText },
  ];

  return (
    <div className="dashboard-shell">
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
        {/* Business brand header */}
        <div style={{ padding: '16px 14px', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              {tenant?.logoUrl ? (
                <img
                  src={resolveAssetUrl(tenant.logoUrl)}
                  alt={tenant.name}
                  style={{ width: 36, height: 36, borderRadius: 9, objectFit: 'cover', border: '1px solid var(--border-color)', flexShrink: 0 }}
                />
              ) : (
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, var(--brand-dark) 0%, var(--brand-dark-2) 100%)',
                    color: 'var(--brand-volt)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Car size={17} />
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    letterSpacing: '-0.02em',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {tenant?.name || tenantSlug}
                </div>
                <div
                  style={{
                    fontSize: '0.68rem',
                    color: 'var(--text-muted)',
                    textTransform: 'capitalize',
                    fontWeight: 600,
                    letterSpacing: '0.02em',
                  }}
                >
                  {userRole} workspace
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={16} />
            </button>
          </div>

          {adminMemberships.length > 1 && (
            <select
              aria-label="Switch admin business"
              className="form-select"
              style={{ marginTop: 10, fontSize: '0.8rem', padding: '7px 10px' }}
              value={tenantSlug}
              onChange={(e) => {
                setSidebarOpen(false);
                navigate(`/admin/${e.target.value}`);
              }}
            >
              {adminMemberships.map((m) => (
                <option key={m._id} value={m.tenantId?.slug}>
                  {m.tenantId?.name} ({m.role})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Navigation */}
        <nav style={{ padding: '10px 10px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div className="sidebar-section-label">Operations</div>
          {operationsNav.map((item) => {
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

          {isAdminOrOwner && (
            <>
              <div className="sidebar-section-label" style={{ marginTop: 8 }}>Admin</div>
              {adminNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </>
          )}
        </nav>

        {/* Footer */}
        <div
          style={{
            padding: '10px 10px',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <Link
            to={`/t/${tenantSlug}`}
            className="sidebar-nav-link"
            style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}
          >
            <ExternalLink size={15} />
            <span>View Storefront</span>
          </Link>
          <button
            type="button"
            className="sidebar-nav-link"
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'var(--danger)',
              width: '100%',
              textAlign: 'left',
            }}
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span className="truncate" style={{ fontWeight: 700, fontSize: '0.9rem', letterSpacing: '-0.01em' }}>
                {tenant?.name || tenantSlug}
              </span>
              {tenant?.status && <Badge status={tenant.status} />}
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
                  background: 'var(--brand-dark)',
                  color: 'var(--brand-volt)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {user?.fullName?.[0]?.toUpperCase() || 'U'}
              </div>
              <span
                style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}
                className="hide-sm"
              >
                {user?.fullName}
              </span>
              <span
                style={{
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  textTransform: 'capitalize',
                  letterSpacing: '0.03em',
                  background: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                  padding: '2px 7px',
                  borderRadius: 999,
                  border: '1px solid var(--border-color)',
                }}
              >
                {userRole}
              </span>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          {error && <ErrorBanner message={error} onRetry={reloadTenant} />}
          {loading ? <Spinner label="Loading workspace..." /> : <Outlet />}
        </main>
      </div>
    </div>
  );
};

export const TenantLayout = () => {
  const { tenantSlug } = useParams();
  return (
    <TenantProvider tenantSlug={tenantSlug} mode="admin">
      <TenantAdminShell />
    </TenantProvider>
  );
};

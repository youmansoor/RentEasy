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

  const navItems = [
    { label: 'Dashboard', to: `/admin/${tenantSlug}`, icon: LayoutDashboard, end: true, show: true },
    { label: 'Vehicles', to: `/admin/${tenantSlug}/vehicles`, icon: Car, show: true },
    { label: 'Categories', to: `/admin/${tenantSlug}/categories`, icon: Tags, show: true },
    { label: 'Branches', to: `/admin/${tenantSlug}/branches`, icon: MapPin, show: true },
    { label: 'Bookings', to: `/admin/${tenantSlug}/bookings`, icon: CalendarCheck, show: true },
    { label: 'Payments', to: `/admin/${tenantSlug}/payments`, icon: CreditCard, show: true },
    { label: 'Customers', to: `/admin/${tenantSlug}/customers`, icon: Users, show: true },
    { label: 'Reviews', to: `/admin/${tenantSlug}/reviews`, icon: MessageSquare, show: true },
    { label: 'Staff & Roles', to: `/admin/${tenantSlug}/staff`, icon: UserCog, show: isAdminOrOwner },
    { label: 'Reports', to: `/admin/${tenantSlug}/reports`, icon: BarChart3, show: isAdminOrOwner },
    { label: 'Subscription', to: `/admin/${tenantSlug}/subscription`, icon: Crown, show: isAdminOrOwner },
    { label: 'Business Profile', to: `/admin/${tenantSlug}/profile`, icon: Settings, show: isAdminOrOwner },
    { label: 'Audit Logs', to: `/admin/${tenantSlug}/audit-logs`, icon: FileText, show: isAdminOrOwner },
  ].filter((item) => item.show);

  return (
    <div className="dashboard-shell">
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div style={{ padding: '18px 16px', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              {tenant?.logoUrl ? (
                <img
                  src={resolveAssetUrl(tenant.logoUrl)}
                  alt={tenant.name}
                  style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover' }}
                />
              ) : (
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: 'var(--brand-dark)',
                    color: 'var(--brand-volt)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Car size={18} />
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.925rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {tenant?.name || tenantSlug}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                  {userRole} workspace
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-ghost btn-sm mobile-menu-btn" onClick={() => setSidebarOpen(false)}>
              <X size={18} />
            </button>
          </div>

          {adminMemberships.length > 1 && (
            <select
              aria-label="Switch admin business"
              className="form-select"
              style={{ marginTop: 12, fontSize: '0.8125rem', padding: '7px 10px' }}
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

        <nav style={{ padding: 12, flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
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

        <div style={{ padding: 12, borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Link to={`/t/${tenantSlug}`} className="btn btn-secondary btn-sm" style={{ width: '100%' }}>
            <ExternalLink size={14} /> View Storefront
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--danger)' }}
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={14} /> Sign Out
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
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{tenant?.name || tenantSlug}</span>
              {tenant?.status && <Badge status={tenant.status} />}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {user?.fullName} <strong style={{ textTransform: 'capitalize' }}>({userRole})</strong>
            </span>
          </div>
        </header>

        <main className="dashboard-content">
          {error && <ErrorBanner message={error} onRetry={reloadTenant} />}
          {loading ? <Spinner label="Loading business workspace..." /> : <Outlet />}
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

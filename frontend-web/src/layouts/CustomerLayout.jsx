import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import { Car, Menu, X, User, LogOut, Building2, CalendarCheck, CreditCard, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TenantProvider, useTenant } from '../context/TenantContext';
import { resolveAssetUrl } from '../utils/formatters';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';

const TenantStorefrontShell = () => {
  const { tenantSlug } = useParams();
  const { tenant, loading, error, errorCode, reloadTenant } = useTenant();
  const { user, isAuthenticated, customerMemberships, adminMemberships, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner size={32} label={`Loading ${tenantSlug}...`} />
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="container" style={{ padding: '72px 20px', maxWidth: 560 }}>
        <EmptyState
          icon={Building2}
          title={errorCode === 'TENANT_NOT_ACTIVE' ? 'Business Unavailable' : 'Rental Business Not Found'}
          description={error || `We could not find an active rental business for "${tenantSlug}".`}
          action={
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary" onClick={reloadTenant}>
                Retry
              </button>
              <Link to="/" className="btn btn-primary">
                Browse RentEasy
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const navLinkStyle = ({ isActive }) => ({
    padding: '8px 12px',
    borderRadius: 6,
    fontSize: '0.875rem',
    fontWeight: isActive ? 700 : 500,
    color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
    backgroundColor: isActive ? 'var(--primary-soft)' : 'transparent',
  });

  const handleTenantSwitch = (e) => {
    const nextSlug = e.target.value;
    if (nextSlug && nextSlug !== tenantSlug) {
      navigate(`/t/${nextSlug}`);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)' }}>
      {/* Top Header */}
      <header
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border-color)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div
          className="container"
          style={{
            height: 68,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <Link to={`/t/${tenantSlug}`} style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            {tenant.logoUrl ? (
              <img
                src={resolveAssetUrl(tenant.logoUrl)}
                alt={tenant.name}
                style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-color)' }}
              />
            ) : (
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  background: 'var(--primary)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Car size={20} />
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {tenant.name}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Powered by RentEasy</div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }} className="desktop-nav">
            <NavLink to={`/t/${tenantSlug}`} end style={navLinkStyle}>
              Home
            </NavLink>
            <NavLink to={`/t/${tenantSlug}/vehicles`} style={navLinkStyle}>
              Vehicles
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to={`/t/${tenantSlug}/bookings`} style={navLinkStyle}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <CalendarCheck size={15} /> Bookings
                  </span>
                </NavLink>
                <NavLink to={`/t/${tenantSlug}/payments`} style={navLinkStyle}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <CreditCard size={15} /> Payments
                  </span>
                </NavLink>
                <NavLink to={`/t/${tenantSlug}/profile`} style={navLinkStyle}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <User size={15} /> Profile
                  </span>
                </NavLink>
              </>
            )}
          </nav>

          {/* Right Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isAuthenticated && customerMemberships.length > 1 && (
              <select
                aria-label="Switch rental business"
                className="form-select"
                style={{ width: 'auto', maxWidth: 170, padding: '6px 10px', fontSize: '0.8125rem' }}
                value={tenantSlug}
                onChange={handleTenantSwitch}
              >
                {customerMemberships.map((m) => (
                  <option key={m._id} value={m.tenantId?.slug}>
                    {m.tenantId?.name}
                  </option>
                ))}
              </select>
            )}

            {adminMemberships.some((m) => m.tenantId?.slug === tenantSlug) && (
              <Link to={`/admin/${tenantSlug}`} className="btn btn-sm btn-tenant">
                <Shield size={14} /> Admin
              </Link>
            )}

            {isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }} className="hide-sm">
                  {user.fullName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate(`/t/${tenantSlug}`);
                  }}
                  className="btn btn-sm btn-secondary"
                  title="Sign out"
                >
                  <LogOut size={14} />
                  <span className="hide-sm">Logout</span>
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <Link to="/login" state={{ from: `/t/${tenantSlug}` }} className="btn btn-sm btn-secondary">
                  Login
                </Link>
                <Link to={`/register?tenant=${tenantSlug}`} className="btn btn-sm btn-primary">
                  Register
                </Link>
              </div>
            )}

            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            style={{
              padding: '12px 20px 18px',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <NavLink to={`/t/${tenantSlug}`} end style={navLinkStyle} onClick={() => setMobileOpen(false)}>
              Home
            </NavLink>
            <NavLink to={`/t/${tenantSlug}/vehicles`} style={navLinkStyle} onClick={() => setMobileOpen(false)}>
              Vehicles
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to={`/t/${tenantSlug}/bookings`} style={navLinkStyle} onClick={() => setMobileOpen(false)}>
                  My Bookings
                </NavLink>
                <NavLink to={`/t/${tenantSlug}/payments`} style={navLinkStyle} onClick={() => setMobileOpen(false)}>
                  My Payments
                </NavLink>
                <NavLink to={`/t/${tenantSlug}/profile`} style={navLinkStyle} onClick={() => setMobileOpen(false)}>
                  Profile & Settings
                </NavLink>
              </>
            )}
            <Link to="/" style={{ padding: '8px 12px', fontSize: '0.875rem', color: 'var(--text-muted)' }} onClick={() => setMobileOpen(false)}>
              All RentEasy Businesses
            </Link>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      {/* Footer */}
      <footer
        style={{
          backgroundColor: 'var(--brand-dark)',
          color: '#cbd5e1',
          padding: '48px 0 30px',
          marginTop: 64,
        }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 28,
          }}
        >
          <div>
            <h4 style={{ color: '#fff', fontSize: '1.05rem', marginBottom: 8 }}>{tenant.name}</h4>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
              {tenant.description || 'Reliable vehicle rentals with transparent pricing and verified fleet quality.'}
            </p>
          </div>
          <div>
            <h5 style={{ color: '#fff', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: 10 }}>Quick Links</h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem' }}>
              <Link to={`/t/${tenantSlug}`}>Home</Link>
              <Link to={`/t/${tenantSlug}/vehicles`}>Browse Vehicles</Link>
              <Link to={`/t/${tenantSlug}/bookings`}>My Bookings</Link>
              <Link to="/">RentEasy Marketplace</Link>
            </div>
          </div>
          <div>
            <h5 style={{ color: '#fff', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: 10 }}>Contact</h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', color: '#94a3b8' }}>
              {tenant.email && <span>Email: {tenant.email}</span>}
              {tenant.phone && <span>Phone: {tenant.phone}</span>}
              {(tenant.address || tenant.city || tenant.country) && (
                <span>{[tenant.address, tenant.city, tenant.country].filter(Boolean).join(', ')}</span>
              )}
            </div>
          </div>
        </div>
        <div
          className="container"
          style={{
            marginTop: 28,
            paddingTop: 18,
            borderTop: '1px solid #1e293b',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            fontSize: '0.8rem',
            color: '#64748b',
          }}
        >
          <span>© {new Date().getFullYear()} {tenant.name}. All rights reserved.</span>
          <span>Powered by RentEasy SaaS</span>
        </div>
      </footer>
    </div>
  );
};

export const CustomerLayout = () => {
  const { tenantSlug } = useParams();
  return (
    <TenantProvider tenantSlug={tenantSlug} mode="public">
      <TenantStorefrontShell />
    </TenantProvider>
  );
};

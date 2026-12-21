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
        <Spinner size={30} label={`Loading ${tenantSlug}…`} />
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
    borderRadius: 8,
    fontSize: '0.875rem',
    fontWeight: isActive ? 700 : 500,
    color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
    backgroundColor: isActive ? 'var(--primary-soft)' : 'transparent',
    transition: 'all 0.14s ease',
    letterSpacing: '-0.01em',
  });

  const handleTenantSwitch = (e) => {
    const nextSlug = e.target.value;
    if (nextSlug && nextSlug !== tenantSlug) {
      navigate(`/t/${nextSlug}`);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)' }}>
      {/* Top Navbar */}
      <header
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderBottom: '1px solid var(--border-color)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div
          className="container"
          style={{
            height: 66,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          {/* Brand */}
          <Link to={`/t/${tenantSlug}`} style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '0 1 auto' }}>
            {tenant.logoUrl ? (
              <img
                src={resolveAssetUrl(tenant.logoUrl)}
                alt={tenant.name}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 9,
                  objectFit: 'cover',
                  border: '1px solid var(--border-color)',
                }}
              />
            ) : (
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 9,
                  background: 'var(--primary)',
                  color: '#fff',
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
              <div
                style={{
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  letterSpacing: '-0.02em',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {tenant.name}
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                Powered by RentEasy
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 2 }} className="desktop-nav">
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
                    <CalendarCheck size={14} /> Bookings
                  </span>
                </NavLink>
                <NavLink to={`/t/${tenantSlug}/payments`} style={navLinkStyle}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <CreditCard size={14} /> Payments
                  </span>
                </NavLink>
                <NavLink to={`/t/${tenantSlug}/profile`} style={navLinkStyle}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <User size={14} /> Profile
                  </span>
                </NavLink>
              </>
            )}
          </nav>

          {/* Right Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {isAuthenticated && customerMemberships.length > 1 && (
              <select
                aria-label="Switch rental business"
                className="form-select hide-sm"
                style={{ width: 'auto', maxWidth: 170, padding: '6px 10px', fontSize: '0.8rem' }}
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
                <Shield size={13} /> Admin
              </Link>
            )}

            {isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    background: 'var(--primary)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                  className="hide-sm"
                >
                  {user.fullName?.[0]?.toUpperCase()}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate(`/t/${tenantSlug}`);
                  }}
                  className="btn btn-sm btn-secondary"
                  title="Sign out"
                >
                  <LogOut size={13} />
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
              padding: '12px 16px 18px',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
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
            {isAuthenticated && customerMemberships.length > 1 && (
              <div style={{ marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
                <label className="form-label" style={{ display: 'block', marginBottom: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Switch Business
                </label>
                <select
                  aria-label="Switch rental business (mobile)"
                  className="form-select"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.85rem' }}
                  value={tenantSlug}
                  onChange={(e) => {
                    setMobileOpen(false);
                    handleTenantSwitch(e);
                  }}
                >
                  {customerMemberships.map((m) => (
                    <option key={m._id} value={m.tenantId?.slug}>
                      {m.tenantId?.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div style={{ marginTop: 6, paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
              <Link
                to="/"
                style={{ padding: '8px 12px', fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block' }}
                onClick={() => setMobileOpen(false)}
              >
                ← All RentEasy Businesses
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Page Content */}
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      {/* Footer */}
      <footer
        style={{
          backgroundColor: 'var(--brand-dark)',
          color: '#94a3b8',
          padding: '48px 0 28px',
          marginTop: 64,
        }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 32,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: 'var(--brand-volt)',
                  color: 'var(--brand-dark)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Car size={16} />
              </div>
              <h4 style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 800 }}>{tenant.name}</h4>
            </div>
            <p style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.65 }}>
              {tenant.description || 'Reliable vehicle rentals with transparent pricing and a verified fleet.'}
            </p>
          </div>

          <div>
            <h5
              style={{
                color: '#fff',
                fontSize: '0.72rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                marginBottom: 12,
              }}
            >
              Quick Links
            </h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.84rem' }}>
              <Link to={`/t/${tenantSlug}`} style={{ color: '#94a3b8', transition: 'color 0.14s' }}>
                Home
              </Link>
              <Link to={`/t/${tenantSlug}/vehicles`} style={{ color: '#94a3b8' }}>
                Browse Vehicles
              </Link>
              <Link to={`/t/${tenantSlug}/bookings`} style={{ color: '#94a3b8' }}>
                My Bookings
              </Link>
              <Link to="/" style={{ color: '#94a3b8' }}>
                RentEasy Marketplace
              </Link>
              <a href="/downloads/renteasy-mobile.apk" download="RentEasy-Mobile.apk" style={{ color: '#94a3b8' }}>
                Download Android App (APK)
              </a>
            </div>
          </div>

          <div>
            <h5
              style={{
                color: '#fff',
                fontSize: '0.72rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                marginBottom: 12,
              }}
            >
              Contact
            </h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.84rem', color: '#64748b' }}>
              {tenant.email && <span>✉ {tenant.email}</span>}
              {tenant.phone && <span>📞 {tenant.phone}</span>}
              {(tenant.address || tenant.city || tenant.country) && (
                <span>📍 {[tenant.address, tenant.city, tenant.country].filter(Boolean).join(', ')}</span>
              )}
            </div>
          </div>
        </div>

        <div
          className="container"
          style={{
            marginTop: 32,
            paddingTop: 20,
            borderTop: '1px solid #1e293b',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            fontSize: '0.78rem',
            color: '#475569',
          }}
        >
          <span>© {new Date().getFullYear()} {tenant.name}. All rights reserved.</span>
          <span>Powered by <strong style={{ color: '#64748b' }}>RentEasy</strong></span>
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

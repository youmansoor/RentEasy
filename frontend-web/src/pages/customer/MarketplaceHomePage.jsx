import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Building2,
  Car,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  LogOut,
  Zap,
  BarChart3,
  Globe,
  Smartphone,
  Download,
  Menu,
  X,
} from 'lucide-react';
import { tenantService } from '../../services/tenantService';
import { subscriptionService } from '../../services/subscriptionService';
import { useAuth } from '../../context/AuthContext';
import { extractApiError, formatCurrency, resolveAssetUrl } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const MarketplaceHomePage = () => {
  const { user, isAuthenticated, customerMemberships, adminMemberships, logout } = useAuth();
  const navigate = useNavigate();

  const [slugInput, setSlugInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [foundTenant, setFoundTenant] = useState(null);
  const [plans, setPlans] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    subscriptionService
      .listPublicPlans()
      .then((res) => setPlans(res.data.plans || []))
      .catch(() => {});
  }, []);

  const handleFindBusiness = async (e) => {
    e.preventDefault();
    const cleaned = slugInput.trim().toLowerCase();
    if (!cleaned) {
      setSearchError('Enter a business slug (e.g. abc-rent-a-car).');
      return;
    }
    setSearching(true);
    setSearchError('');
    setFoundTenant(null);
    try {
      const res = await tenantService.getPublicTenant(cleaned);
      setFoundTenant(res.data.tenant);
    } catch (err) {
      setSearchError(extractApiError(err, 'No active rental business found for that slug.'));
    } finally {
      setSearching(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)' }}>

      {/* ── Navbar ── */}
      <header
        style={{
          backgroundColor: 'rgba(255,255,255,0.95)',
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
          style={{ height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}
        >
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 11, textDecoration: 'none' }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                background: 'linear-gradient(135deg, var(--brand-dark) 0%, var(--brand-dark-2) 100%)',
                color: 'var(--brand-volt)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(18,25,35,0.2)',
              }}
            >
              <Car size={19} strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.03em', color: 'var(--text-primary)' }}>
                RentEasy
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.01em' }}>
                Premium Mobility SaaS
              </div>
            </div>
          </Link>

          <div className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <a href="#mobile-app" className="btn btn-sm btn-ghost">
              <Smartphone size={14} /> Mobile App
            </a>
            <Link to="/register-business" className="btn btn-sm btn-secondary">
              List Your Fleet
            </Link>
            <Link to="/platform/login" className="btn btn-sm btn-ghost" style={{ color: 'var(--text-muted)' }}>
              <ShieldCheck size={14} /> Platform
            </Link>
            {isAuthenticated ? (
              <>
                <Link to="/account" className="btn btn-sm btn-secondary">
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: 'var(--primary)',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                    }}
                  >
                    {user.fullName?.[0]?.toUpperCase()}
                  </div>
                  {user.fullName.split(' ')[0]}
                </Link>
                <button type="button" onClick={logout} className="btn btn-sm btn-ghost">
                  <LogOut size={14} />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-sm btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-sm btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm mobile-menu-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {mobileOpen && (
          <div
            style={{
              padding: '12px 16px 18px',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <a
              href="#mobile-app"
              className="btn btn-sm btn-ghost"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => setMobileOpen(false)}
            >
              <Smartphone size={14} /> Mobile App
            </a>
            <Link
              to="/register-business"
              className="btn btn-sm btn-secondary"
              style={{ justifyContent: 'flex-start' }}
              onClick={() => setMobileOpen(false)}
            >
              List Your Fleet
            </Link>
            <Link
              to="/platform/login"
              className="btn btn-sm btn-ghost"
              style={{ justifyContent: 'flex-start', color: 'var(--text-muted)' }}
              onClick={() => setMobileOpen(false)}
            >
              <ShieldCheck size={14} /> Platform Admin
            </Link>
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {isAuthenticated ? (
                <>
                  <Link
                    to="/account"
                    className="btn btn-sm btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => setMobileOpen(false)}
                  >
                    Account ({user.fullName.split(' ')[0]})
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="btn btn-sm btn-ghost"
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-sm btn-secondary" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>
                    Sign In
                  </Link>
                  <Link to="/register" className="btn btn-sm btn-primary" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ── Hero ── */}
      <section
        style={{
          background:
            'radial-gradient(ellipse at 75% 10%, rgba(83,109,254,0.28) 0%, transparent 50%), linear-gradient(150deg, #0d1117 0%, #121923 60%, #1a2535 100%)',
          color: '#fff',
          padding: '80px 0 88px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
            pointerEvents: 'none',
          }}
        />

        <div className="container" style={{ maxWidth: 960, textAlign: 'center', position: 'relative' }}>
          {/* Pill badge */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '5px 14px',
              borderRadius: 999,
              backgroundColor: 'rgba(197,243,106,0.12)',
              border: '1px solid rgba(197,243,106,0.3)',
              color: 'var(--brand-volt)',
              fontSize: '0.8rem',
              fontWeight: 600,
              marginBottom: 24,
              letterSpacing: '-0.01em',
            }}
          >
            <Sparkles size={13} />
            Independent Rental Storefronts · One Unified Account
          </div>

          <h1
            style={{
              color: '#fff',
              fontSize: 'clamp(2.2rem, 5vw, 3.5rem)',
              fontWeight: 800,
              marginBottom: 18,
              letterSpacing: '-0.035em',
              lineHeight: 1.1,
            }}
          >
            Your Journey.
            <br />
            <span style={{ color: 'var(--brand-volt)' }}>Your Rules.</span>
          </h1>

          <p
            style={{
              color: '#94a3b8',
              fontSize: '1.1rem',
              maxWidth: 580,
              margin: '0 auto 36px',
              lineHeight: 1.7,
            }}
          >
            Find trusted rental partners, browse verified fleets, and make every trip effortless — all from one platform.
          </p>

          {/* Search bar */}
          <form
            onSubmit={handleFindBusiness}
            className="marketplace-search-form"
          >
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px' }}>
              <Search size={17} color="#737b87" strokeWidth={2} style={{ flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Find a rental business (e.g. abc-rent-a-car)"
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                style={{
                  border: 'none',
                  outline: 'none',
                  width: '100%',
                  fontSize: '0.925rem',
                  color: '#121923',
                  padding: '14px 0',
                  background: 'transparent',
                }}
              />
            </div>
            <button
              type="submit"
              className="btn btn-volt marketplace-search-btn"
              disabled={searching}
            >
              {searching ? 'Searching…' : 'Find Business'}
            </button>
          </form>

          {/* Trust signals */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 28,
              flexWrap: 'wrap',
              marginTop: 22,
              fontSize: '0.8rem',
              color: '#4a5568',
            }}
          >
            <span>✓ Verified Local Fleets</span>
            <span>✓ Transparent Daily Pricing</span>
            <span>✓ Real-time Booking Tracking</span>
          </div>

          {/* Search results */}
          {searchError && (
            <div style={{ maxWidth: 560, margin: '16px auto 0', textAlign: 'left' }}>
              <ErrorBanner message={searchError} />
            </div>
          )}

          {foundTenant && (
            <div
              className="card card-padded"
              style={{
                maxWidth: 560,
                margin: '18px auto 0',
                textAlign: 'left',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {foundTenant.logoUrl ? (
                  <img
                    src={resolveAssetUrl(foundTenant.logoUrl)}
                    alt={foundTenant.name}
                    style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border-color)' }}
                  />
                ) : (
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      background: 'var(--primary-soft)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Building2 size={20} />
                  </div>
                )}
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{foundTenant.name}</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {[foundTenant.city, foundTenant.country].filter(Boolean).join(', ') || `/${foundTenant.slug}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate(`/t/${foundTenant.slug}`)}
                style={{ flexShrink: 0 }}
              >
                Open <ArrowRight size={13} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── Authenticated Workspaces ── */}
      {isAuthenticated && (customerMemberships.length > 0 || adminMemberships.length > 0) && (
        <section className="container" style={{ padding: '44px 24px 12px' }}>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, letterSpacing: '-0.02em' }}>Your Businesses</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 4 }}>
              Jump directly into any storefront or admin workspace you belong to.
            </p>
          </div>
          <div className="cards-grid">
            {customerMemberships.map((m) => {
              const t = m.tenantId;
              const isAdmin = ['owner', 'admin', 'staff'].includes(m.role);
              return (
                <div
                  key={m._id}
                  className="card card-padded"
                  style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ fontSize: '1.025rem', fontWeight: 700, letterSpacing: '-0.01em' }}>
                        {t?.name || 'Business'}
                      </h3>
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>/{t?.slug}</p>
                    </div>
                    <Badge status={t?.status || 'Active'} />
                  </div>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <span
                      style={{
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 6,
                        padding: '2px 8px',
                        fontWeight: 600,
                        textTransform: 'capitalize',
                      }}
                    >
                      {m.role}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto', flexWrap: 'wrap' }}>
                    {t?.status === 'Active' && (
                      <Link to={`/t/${t.slug}`} className="btn btn-sm btn-primary">
                        Storefront <ArrowRight size={12} />
                      </Link>
                    )}
                    {isAdmin && t?.status === 'Active' && (
                      <Link to={`/admin/${t.slug}`} className="btn btn-sm btn-tenant">
                        Admin
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Feature Highlights ── */}
      <section className="container" style={{ padding: '52px 24px 12px' }}>
        <div style={{ textAlign: 'center', maxWidth: 580, margin: '0 auto 36px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.025em' }}>
            Everything a rental business needs
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: 10, lineHeight: 1.6 }}>
            One platform, full isolation. Each business gets its own branded storefront, staff workspace, and billing.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 20,
          }}
        >
          {[
            {
              icon: Zap,
              color: 'var(--brand-volt)',
              bg: 'rgba(197,243,106,0.1)',
              title: 'Instant Storefront',
              desc: 'Go live with your own branded rental site in minutes. Full fleet management included.',
            },
            {
              icon: BarChart3,
              color: 'var(--primary)',
              bg: 'var(--primary-soft)',
              title: 'Operational Insights',
              desc: 'Dashboard stats, revenue tracking, audit logs, and downloadable reports.',
            },
            {
              icon: Globe,
              color: '#10b981',
              bg: '#d1fae5',
              title: 'Multi-Branch & Staff',
              desc: 'Manage multiple locations and assign roles to staff with granular permissions.',
            },
          ].map(({ icon: Icon, color, bg, title, desc }) => (
            <div key={title} className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: bg,
                  color: color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={20} strokeWidth={1.8} />
              </div>
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{title}</h3>
                <p style={{ fontSize: '0.845rem', color: 'var(--text-secondary)', marginTop: 5, lineHeight: 1.6 }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── SaaS Plans ── */}
      {plans.length > 0 && (
        <section className="container" style={{ padding: '44px 24px 60px' }}>
          <div style={{ textAlign: 'center', maxWidth: 560, margin: '0 auto 32px' }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-0.025em' }}>
              Run a Vehicle Rental Business?
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem', marginTop: 10, lineHeight: 1.6 }}>
              Launch your branded RentEasy storefront. Manage branches, fleet, bookings, and staff on one isolated platform.
            </p>
          </div>

          <div className="cards-grid">
            {plans.map((plan) => (
              <div
                key={plan._id}
                className="card card-padded"
                style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{plan.name}</h3>
                  <p style={{ fontSize: '0.845rem', color: 'var(--text-secondary)', marginTop: 5 }}>
                    {plan.description}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                  <span style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--text-primary)' }}>
                    {formatCurrency(plan.monthlyPrice, plan.currency)}
                  </span>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>/month</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.845rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} color="var(--success)" strokeWidth={2.5} />
                    Up to {plan.limits?.maxVehicles} vehicles
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} color="var(--success)" strokeWidth={2.5} />
                    Up to {plan.limits?.maxBranches} branches
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={14} color="var(--success)" strokeWidth={2.5} />
                    Up to {plan.limits?.maxStaff} staff members
                  </div>
                </div>
                <Link to="/register-business" className="btn btn-secondary" style={{ marginTop: 'auto' }}>
                  Register Your Business
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Mobile App Download ── */}
      <section id="mobile-app" className="container" style={{ padding: '12px 24px 72px' }}>
        <div
          className="card card-padded mobile-app-banner"
        >
          <div style={{ flex: '1 1 260px', maxWidth: 560 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '4px 12px',
                borderRadius: 999,
                backgroundColor: 'rgba(197,243,106,0.12)',
                border: '1px solid rgba(197,243,106,0.3)',
                color: 'var(--brand-volt)',
                fontSize: '0.76rem',
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              <Smartphone size={13} />
              RentEasy Android App · v1.0.0
            </div>
            <h2 style={{ color: '#fff', fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.025em' }}>
              Rent vehicles on the go
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.92rem', marginTop: 10, lineHeight: 1.65 }}>
              Download the RentEasy Android APK directly to browse local fleets, manage bookings, view digital QR passes, and track payments from your phone.
            </p>
            <p style={{ color: '#64748b', fontSize: '0.8rem', marginTop: 10 }}>
              Note: When testing against a local backend, set your server URL in the app under{' '}
              <strong style={{ color: '#cbd5e1' }}>Profile → API Server URL</strong>.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
            <a
              href="/downloads/renteasy-mobile.apk"
              download="RentEasy-Mobile.apk"
              className="btn btn-volt"
              style={{ padding: '13px 24px', fontSize: '0.95rem', fontWeight: 700 }}
            >
              <Download size={17} /> Download Android APK
            </a>
            <span style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
              Android 6.0+ · Release build (~55 MB)
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

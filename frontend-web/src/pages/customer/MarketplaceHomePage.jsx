import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Building2, Car, ArrowRight, ShieldCheck, CheckCircle2, Sparkles, LogOut } from 'lucide-react';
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
      setSearchError('Enter a business slug (for example: abc-rent-a-car).');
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
      {/* Top Navbar */}
      <header style={{ backgroundColor: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)' }}>
        <div
          className="container"
          style={{ height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}
        >
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 9,
                background: 'linear-gradient(135deg, #2563eb, #0d9488)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Car size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>RentEasy</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Multi-Tenant Vehicle Rental SaaS</div>
            </div>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/register-business" className="btn btn-sm btn-secondary">
              List Your Fleet
            </Link>
            <Link to="/platform/login" className="btn btn-sm btn-ghost">
              <ShieldCheck size={15} /> Platform Admin
            </Link>
            {isAuthenticated ? (
              <>
                <Link to="/account" className="btn btn-sm btn-secondary">
                  {user.fullName}
                </Link>
                <button type="button" onClick={logout} className="btn btn-sm btn-ghost">
                  <LogOut size={15} /> Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-sm btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-sm btn-primary">
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #0f766e 100%)',
          color: '#fff',
          padding: '64px 0',
        }}
      >
        <div className="container" style={{ maxWidth: 920, textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: 'rgba(255,255,255,0.12)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              marginBottom: 18,
            }}
          >
            <Sparkles size={14} /> Independent Rental Storefronts • One Unified Account
          </div>
          <h1 style={{ color: '#fff', fontSize: 'clamp(1.9rem, 4vw, 2.85rem)', fontWeight: 800, marginBottom: 14 }}>
            Rent from Trusted Local & Regional Vehicle Fleets
          </h1>
          <p style={{ color: '#cbd5e1', fontSize: '1.05rem', maxWidth: 660, margin: '0 auto 28px' }}>
            Enter a rental business slug to open their dedicated storefront, browse live fleet availability, and book
            vehicles securely.
          </p>

          <form
            onSubmit={handleFindBusiness}
            style={{
              display: 'flex',
              gap: 10,
              maxWidth: 560,
              margin: '0 auto',
              background: '#fff',
              padding: 8,
              borderRadius: 12,
              boxShadow: 'var(--shadow-lg)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 10 }}>
              <Search size={18} color="#64748b" />
              <input
                type="text"
                placeholder="Enter business slug (e.g. abc-rent-a-car)"
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                style={{
                  border: 'none',
                  outline: 'none',
                  width: '100%',
                  fontSize: '0.95rem',
                  color: '#0f172a',
                }}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={searching}>
              {searching ? 'Searching...' : 'Find Business'}
            </button>
          </form>

          {searchError && (
            <div style={{ maxWidth: 560, margin: '14px auto 0', textAlign: 'left' }}>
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
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {foundTenant.logoUrl ? (
                  <img
                    src={resolveAssetUrl(foundTenant.logoUrl)}
                    alt={foundTenant.name}
                    style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 10,
                      background: 'var(--primary-soft)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Building2 size={22} />
                  </div>
                )}
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{foundTenant.name}</h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {[foundTenant.city, foundTenant.country].filter(Boolean).join(', ') || foundTenant.slug}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate(`/t/${foundTenant.slug}`)}
              >
                Open Storefront <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Authenticated User's Workspaces */}
      {isAuthenticated && (customerMemberships.length > 0 || adminMemberships.length > 0) && (
        <section className="container" style={{ padding: '40px 20px 10px' }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 6 }}>Your Authorized Businesses</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
            Jump directly into any rental storefront or administrative workspace you belong to.
          </p>
          <div className="cards-grid">
            {customerMemberships.map((m) => {
              const t = m.tenantId;
              const isAdmin = ['owner', 'admin', 'staff'].includes(m.role);
              return (
                <div key={m._id} className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{t?.name || 'Business'}</h3>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/{t?.slug}</p>
                    </div>
                    <Badge status={t?.status || 'Active'} />
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Role: <strong style={{ textTransform: 'capitalize' }}>{m.role}</strong>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto', flexWrap: 'wrap' }}>
                    {t?.status === 'Active' && (
                      <Link to={`/t/${t.slug}`} className="btn btn-sm btn-primary">
                        Open Storefront
                      </Link>
                    )}
                    {isAdmin && t?.status === 'Active' && (
                      <Link to={`/admin/${t.slug}`} className="btn btn-sm btn-tenant">
                        Admin Dashboard
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SaaS Plans Section */}
      <section className="container" style={{ padding: '48px 20px' }}>
        <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 32px' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 8 }}>Run a Vehicle Rental Business?</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Launch your own branded RentEasy storefront, manage branches, fleet, bookings, and staff on one isolated
            platform.
          </p>
        </div>

        <div className="cards-grid">
          {plans.map((plan) => (
            <div key={plan._id} className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800 }}>{plan.name}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>{plan.description}</p>
              </div>
              <div>
                <span style={{ fontSize: '1.75rem', fontWeight: 800 }}>
                  {formatCurrency(plan.monthlyPrice, plan.currency)}
                </span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}> / month</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} color="#16a34a" /> Up to {plan.limits?.maxVehicles} vehicles
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} color="#16a34a" /> Up to {plan.limits?.maxBranches} branches
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} color="#16a34a" /> Up to {plan.limits?.maxStaff} staff members
                </div>
              </div>
              <Link to="/register-business" className="btn btn-secondary" style={{ marginTop: 'auto' }}>
                Register Your Business
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

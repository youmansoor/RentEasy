import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Car, ShieldCheck, Clock, Award, Star, ArrowRight, MapPin, Fuel, Gauge } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { vehicleService } from '../../services/vehicleService';
import { branchService } from '../../services/branchService';
import { formatCurrency, resolveAssetUrl } from '../../utils/formatters';
import { Spinner } from '../../components/common/Spinner';

export const CustomerHomePage = () => {
  const { tenantSlug } = useParams();
  const { tenant, settings } = useTenant();
  const [featuredVehicles, setFeaturedVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      vehicleService.listVehicles(tenantSlug, { availableOnly: 'true', limit: 6 }),
      vehicleService.listCategories(tenantSlug),
      branchService.listBranches(tenantSlug, { status: 'Active' }),
    ])
      .then(([vehRes, catRes, branchRes]) => {
        if (!isMounted) return;
        setFeaturedVehicles(vehRes.data.vehicles || []);
        setCategories(catRes.data.categories || []);
        setBranches(branchRes.data.branches || []);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [tenantSlug]);

  return (
    <div>
      {/* Hero */}
      <section
        style={{
          background: 'radial-gradient(circle at 85% 20%, rgba(83, 109, 254, 0.24), transparent 45%), linear-gradient(135deg, #121923 0%, #202a36 100%)',
          color: '#fff',
          padding: '68px 0 60px',
        }}
      >
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 36, alignItems: 'center' }}>
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 13px',
                borderRadius: 999,
                background: 'rgba(197, 243, 106, 0.14)',
                border: '1px solid rgba(197, 243, 106, 0.35)',
                color: 'var(--brand-volt)',
                fontSize: '0.8125rem',
                fontWeight: 600,
                marginBottom: 16,
              }}
            >
              <ShieldCheck size={15} /> Verified Fleet & Instant Booking
            </div>
            <h1 style={{ color: '#fff', fontSize: 'clamp(2rem, 4.2vw, 2.9rem)', fontWeight: 800, marginBottom: 14, letterSpacing: '-0.025em' }}>
              Drive with Confidence from {tenant.name}
            </h1>
            <p style={{ color: '#cbd5e1', fontSize: '1.05rem', marginBottom: 26, lineHeight: 1.65 }}>
              {tenant.description || 'Premium vehicles, verified maintenance, transparent pricing, and flexible rental options.'}
            </p>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
              <Link to={`/t/${tenantSlug}/vehicles`} className="btn btn-volt btn-lg">
                Explore All Vehicles <ArrowRight size={16} />
              </Link>
              {branches.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#94a3b8', fontSize: '0.85rem' }}>
                  <MapPin size={16} /> {branches.length} pickup locations available
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                borderRadius: 20,
                padding: 24,
                border: '1px solid rgba(255, 255, 255, 0.12)',
                backdropFilter: 'blur(8px)',
                width: '100%',
                maxWidth: 420,
              }}
            >
              <h3 style={{ color: '#fff', fontSize: '1.1rem', marginBottom: 16 }}>Quick Rental Overview</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.9rem', color: '#e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Rental Currency:</span>
                  <strong>{settings?.currency || 'USD'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Min Rental Duration:</span>
                  <strong>{settings?.minRentalDays || 1} Day(s)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Max Rental Duration:</span>
                  <strong>{settings?.maxRentalDays || 30} Day(s)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Available Branches:</span>
                  <strong>{branches.length || 'Main Office'}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="container" style={{ padding: '44px 20px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Explore by Category</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Find the perfect vehicle type for your trip</p>
            </div>
            <Link to={`/t/${tenantSlug}/vehicles`} style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 600 }}>
              View all
            </Link>
          </div>
          <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8 }}>
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/t/${tenantSlug}/vehicles?categoryId=${cat._id}`}
                className="card"
                style={{
                  minWidth: 160,
                  padding: '16px 18px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{cat.name}</div>
                {cat.description && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{cat.description}</div>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Vehicles */}
      <section className="container" style={{ padding: '36px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Featured Fleet</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Handpicked vehicles ready for immediate rental</p>
          </div>
          <Link to={`/t/${tenantSlug}/vehicles`} className="btn btn-sm btn-secondary">
            Browse All Fleet
          </Link>
        </div>

        {loading ? (
          <Spinner label="Loading featured vehicles..." />
        ) : featuredVehicles.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No vehicles currently available for rental.</p>
        ) : (
          <div className="cards-grid">
            {featuredVehicles.map((v) => (
              <div key={v._id} className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ height: 180, background: '#f1f5f9', position: 'relative' }}>
                  {v.images && v.images.length > 0 ? (
                    <img
                      src={resolveAssetUrl(v.images[0].url)}
                      alt={v.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                      <Car size={42} />
                    </div>
                  )}
                  {v.averageRating > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 10,
                        right: 10,
                        background: 'rgba(15, 23, 42, 0.85)',
                        color: '#facc15',
                        padding: '3px 8px',
                        borderRadius: 999,
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Star size={12} fill="#facc15" /> {v.averageRating.toFixed(1)}
                    </div>
                  )}
                </div>

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{v.name}</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{v.brand} {v.model} {v.year ? `(${v.year})` : ''}</p>
                  </div>

                  <div style={{ display: 'flex', gap: 12, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Fuel size={13} /> {v.fuelType}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Gauge size={13} /> {v.transmission}</span>
                    <span>{v.seatingCapacity} Seats</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
                    <div>
                      <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>{formatCurrency(v.dailyPrice, settings?.currency)}</span>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}> / day</span>
                    </div>
                    <Link to={`/t/${tenantSlug}/vehicles/${v._id}`} className="btn btn-sm btn-primary">
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Why Choose Us */}
      <section style={{ backgroundColor: 'var(--bg-surface)', padding: '54px 0', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
        <div className="container" style={{ textAlign: 'center', maxWidth: 840, margin: '0 auto 36px' }}>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: 8 }}>Why Rent from {tenant.name}?</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>We deliver an effortless rental experience backed by modern digital management.</p>
        </div>

        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 24 }}>
          <div className="card card-padded" style={{ textAlign: 'center' }}>
            <Award size={32} color="var(--primary)" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 6 }}>Certified Fleet</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>All vehicles undergo routine mechanical safety checks and sanitization.</p>
          </div>
          <div className="card card-padded" style={{ textAlign: 'center' }}>
            <Clock size={32} color="var(--tenant-accent)" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 6 }}>Instant Booking Requests</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Reserve dates online in minutes and track your confirmation status live.</p>
          </div>
          <div className="card card-padded" style={{ textAlign: 'center' }}>
            <ShieldCheck size={32} color="#16a34a" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 6 }}>Transparent Pricing</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>No surprise fees or hidden charges. Total costs calculated strictly per day.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

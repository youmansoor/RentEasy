import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Car, Search, Filter, Star, Fuel, Gauge, SlidersHorizontal, X } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { vehicleService } from '../../services/vehicleService';
import { branchService } from '../../services/branchService';
import { formatCurrency, resolveAssetUrl, extractApiError } from '../../utils/formatters';
import { FUEL_TYPES, TRANSMISSIONS } from '../../constants/enums';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const VehicleListPage = () => {
  const { tenantSlug } = useParams();
  const { settings } = useTenant();
  const [searchParams, setSearchParams] = useSearchParams();

  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [branches, setBranches] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Read URL query filters
  const search = searchParams.get('search') || '';
  const categoryId = searchParams.get('categoryId') || '';
  const branchId = searchParams.get('branchId') || '';
  const fuelType = searchParams.get('fuelType') || '';
  const transmission = searchParams.get('transmission') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const sortOrder = searchParams.get('sortOrder') || 'desc';
  const page = Number(searchParams.get('page') || '1');

  useEffect(() => {
    Promise.all([
      vehicleService.listCategories(tenantSlug),
      branchService.listBranches(tenantSlug, { status: 'Active' }),
    ])
      .then(([catRes, branchRes]) => {
        setCategories(catRes.data.categories || []);
        setBranches(branchRes.data.branches || []);
      })
      .catch(() => {});
  }, [tenantSlug]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');

    const params = {
      availableOnly: 'true',
      page,
      limit: 9,
      sortBy,
      sortOrder,
    };
    if (search) params.search = search;
    if (categoryId) params.categoryId = categoryId;
    if (branchId) params.branchId = branchId;
    if (fuelType) params.fuelType = fuelType;
    if (transmission) params.transmission = transmission;
    if (minPrice) params.minPrice = minPrice;
    if (maxPrice) params.maxPrice = maxPrice;

    vehicleService
      .listVehicles(tenantSlug, params)
      .then((res) => {
        if (!isMounted) return;
        setVehicles(res.data.vehicles || []);
        setMeta(res.meta);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(extractApiError(err, 'Failed to load vehicles.'));
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [tenantSlug, search, categoryId, branchId, fuelType, transmission, minPrice, maxPrice, sortBy, sortOrder, page]);

  const updateParam = (key, value) => {
    const updated = new URLSearchParams(searchParams);
    if (value) updated.set(key, value);
    else updated.delete(key);
    updated.set('page', '1');
    setSearchParams(updated);
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="container" style={{ padding: '32px 20px' }}>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Available Vehicles</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Choose from our fleet of verified vehicles ready for hire
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm mobile-menu-btn"
          onClick={() => setFiltersOpen((prev) => !prev)}
        >
          <SlidersHorizontal size={14} /> {filtersOpen ? 'Hide Filters' : 'Filter & Search'}
        </button>
      </div>

      <ErrorBanner message={error} />

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 24 }} className="responsive-split">
        {/* Sidebar Filters */}
        <aside
          className={`card card-padded filter-sidebar ${filtersOpen ? 'open' : ''}`}
          style={{ height: 'fit-content', display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Filter size={16} /> Filters
            </h3>
            {(search || categoryId || branchId || fuelType || transmission || minPrice || maxPrice) && (
              <button
                type="button"
                onClick={clearFilters}
                className="btn btn-ghost btn-sm"
                style={{ fontSize: '0.75rem', padding: '4px 8px' }}
              >
                Clear all
              </button>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Search</label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                placeholder="Name, brand, model..."
                value={search}
                onChange={(e) => updateParam('search', e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => updateParam('search', '')}
                  className="btn-ghost"
                  style={{ position: 'absolute', right: 8, top: 8, border: 'none', background: 'transparent' }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={categoryId}
              onChange={(e) => updateParam('categoryId', e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {branches.length > 0 && (
            <div className="form-group">
              <label className="form-label">Branch Location</label>
              <select
                className="form-select"
                value={branchId}
                onChange={(e) => updateParam('branchId', e.target.value)}
              >
                <option value="">All Branches</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Fuel Type</label>
            <select
              className="form-select"
              value={fuelType}
              onChange={(e) => updateParam('fuelType', e.target.value)}
            >
              <option value="">All Fuel Types</option>
              {FUEL_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Transmission</label>
            <select
              className="form-select"
              value={transmission}
              onChange={(e) => updateParam('transmission', e.target.value)}
            >
              <option value="">All Transmissions</option>
              {TRANSMISSIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Sort By</label>
            <select
              className="form-select"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split(':');
                const updated = new URLSearchParams(searchParams);
                updated.set('sortBy', sb);
                updated.set('sortOrder', so);
                setSearchParams(updated);
              }}
            >
              <option value="createdAt:desc">Newest First</option>
              <option value="dailyPrice:asc">Price: Low to High</option>
              <option value="dailyPrice:desc">Price: High to Low</option>
              <option value="averageRating:desc">Highest Rated</option>
            </select>
          </div>
        </aside>

        {/* Vehicles Grid */}
        <section>
          {loading ? (
            <Spinner label="Searching fleet..." />
          ) : vehicles.length === 0 ? (
            <EmptyState
              icon={Car}
              title="No vehicles match your criteria"
              description="Try adjusting your filters or search keywords to view available vehicles."
              action={
                <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                  Reset Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="cards-grid">
                {vehicles.map((v) => (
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
                          <Car size={38} />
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
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {v.brand} {v.model} {v.year ? `(${v.year})` : ''}
                        </p>
                      </div>

                      <div style={{ display: 'flex', gap: 10, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Fuel size={13} /> {v.fuelType}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Gauge size={13} /> {v.transmission}</span>
                        <span>{v.seatingCapacity} Seats</span>
                      </div>

                      {v.branchId?.name && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          Location: <strong>{v.branchId.name}</strong>
                        </div>
                      )}

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 'auto',
                          paddingTop: 10,
                          borderTop: '1px solid var(--border-color)',
                        }}
                      >
                        <div>
                          <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                            {formatCurrency(v.dailyPrice, settings?.currency)}
                          </span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}> / day</span>
                        </div>
                        <Link to={`/t/${tenantSlug}/vehicles/${v._id}`} className="btn btn-sm btn-primary">
                          Details & Book
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <Pagination meta={meta} onPageChange={(p) => updateParam('page', p)} />
            </>
          )}
        </section>
      </div>
    </div>
  );
};

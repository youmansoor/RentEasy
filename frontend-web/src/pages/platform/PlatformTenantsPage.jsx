import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, Search, Eye, Filter } from 'lucide-react';
import { platformService } from '../../services/platformService';
import { formatDate, extractApiError } from '../../utils/formatters';
import { TENANT_STATUSES } from '../../constants/enums';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const PlatformTenantsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tenants, setTenants] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const status = searchParams.get('status') || '';
  const search = searchParams.get('search') || '';
  const page = Number(searchParams.get('page') || '1');

  const loadTenants = () => {
    setLoading(true);
    setError('');
    const params = { page, limit: 12 };
    if (status) params.status = status;
    if (search) params.search = search;

    platformService
      .listTenants(params)
      .then((res) => {
        setTenants(res.data.tenants || []);
        setMeta(res.meta);
      })
      .catch((err) => setError(extractApiError(err, 'Failed to load tenants.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTenants();
  }, [status, search, page]);

  const updateParam = (key, val) => {
    const updated = new URLSearchParams(searchParams);
    if (val) updated.set(key, val);
    else updated.delete(key);
    updated.set('page', '1');
    setSearchParams(updated);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Tenant Directory</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Review, approve, suspend and inspect all vehicle rental businesses on RentEasy
        </p>
      </div>

      <ErrorBanner message={error} />

      <div className="card card-padded" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            className="form-input"
            placeholder="Search by business name, slug, code or owner email..."
            value={search}
            onChange={(e) => updateParam('search', e.target.value)}
          />
        </div>
        <select
          className="form-select"
          style={{ width: 'auto' }}
          value={status}
          onChange={(e) => updateParam('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {TENANT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading tenants..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Business</th>
                  <th>Slug / Code</th>
                  <th>Owner</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tenants.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No tenants match the query.
                    </td>
                  </tr>
                ) : (
                  tenants.map((t) => (
                    <tr key={t._id}>
                      <td>
                        <strong>{t.name}</strong>
                      </td>
                      <td>
                        <div><code>/{t.slug}</code></div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t.businessCode}</div>
                      </td>
                      <td>
                        <div>{t.ownerUserId?.fullName || 'Owner'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.ownerUserId?.email}</div>
                      </td>
                      <td>{[t.city, t.country].filter(Boolean).join(', ') || '—'}</td>
                      <td>
                        <Badge status={t.status} />
                      </td>
                      <td>
                        <Link to={`/platform/tenants/${t._id}`} className="btn btn-sm btn-platform">
                          <Eye size={13} /> Details
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div style={{ padding: '0 16px 16px' }}>
            <Pagination meta={meta} onPageChange={(p) => updateParam('page', p)} />
          </div>
        </div>
      )}
    </div>
  );
};

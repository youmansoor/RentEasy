import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Users, Search } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { tenantService } from '../../services/tenantService';
import { formatDate, extractApiError } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantCustomersPage = () => {
  const { tenantSlug } = useParams();
  const { userRole } = useTenant();
  const toast = useToast();

  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isAdminOrOwner = ['owner', 'admin'].includes(userRole);

  const loadCustomers = () => {
    setLoading(true);
    const params = { page, limit: 12 };
    if (search) params.search = search;

    tenantService
      .listCustomers(tenantSlug, params)
      .then((res) => {
        setCustomers(res.data.customers || []);
        setMeta(res.meta);
      })
      .catch((err) => setError(extractApiError(err, 'Failed to load customers.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCustomers();
  }, [tenantSlug, page]);

  const toggleStatus = async (cust) => {
    const nextStatus = cust.status === 'Active' ? 'Suspended' : 'Active';
    try {
      await tenantService.updateCustomerStatus(tenantSlug, cust._id, nextStatus);
      toast.success(`Customer status changed to ${nextStatus}.`);
      loadCustomers();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update customer status.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Customer Directory</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          View registered customer memberships and manage tenant access permissions
        </p>
      </div>

      <ErrorBanner message={error} />

      <div className="card card-padded" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            className="form-input"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadCustomers()}
          />
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadCustomers}>
          Search
        </button>
      </div>

      {loading ? (
        <Spinner label="Loading customer roster..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Joined Date</th>
                  <th>Status</th>
                  {isAdminOrOwner && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No customers found.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <strong>{c.userId?.fullName || 'Customer'}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.userId?.email}</div>
                      </td>
                      <td>{c.userId?.phone || '—'}</td>
                      <td>{formatDate(c.joinedAt || c.createdAt)}</td>
                      <td>
                        <Badge status={c.status} />
                      </td>
                      {isAdminOrOwner && (
                        <td>
                          <button
                            type="button"
                            onClick={() => toggleStatus(c)}
                            className={`btn btn-sm ${c.status === 'Active' ? 'btn-ghost' : 'btn-tenant'}`}
                            style={c.status === 'Active' ? { color: 'var(--danger)' } : {}}
                          >
                            {c.status === 'Active' ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div style={{ padding: '0 16px 16px' }}>
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
};

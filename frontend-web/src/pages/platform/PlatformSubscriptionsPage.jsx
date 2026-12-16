import { useEffect, useState } from 'react';
import { CreditCard, Search } from 'lucide-react';
import { platformService } from '../../services/platformService';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';
import { SUBSCRIPTION_STATUSES } from '../../constants/enums';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const PlatformSubscriptionsPage = () => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSubscriptions = () => {
    setLoading(true);
    const params = { page, limit: 12 };
    if (statusFilter) params.status = statusFilter;

    platformService
      .listSubscriptions(params)
      .then((res) => {
        setSubscriptions(res.data.subscriptions || []);
        setMeta(res.meta);
      })
      .catch((err) => setError(extractApiError(err, 'Failed to load subscriptions.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSubscriptions();
  }, [page, statusFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Tenant Subscriptions</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Monitor active, trial, and past-due SaaS tenant memberships
        </p>
      </div>

      <ErrorBanner message={error} />

      <div className="card card-padded" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <select
          className="form-select"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Subscription Statuses</option>
          {SUBSCRIPTION_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading subscriptions..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th>Assigned Plan</th>
                  <th>Cycle</th>
                  <th>Current Period End</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No subscriptions found.
                    </td>
                  </tr>
                ) : (
                  subscriptions.map((s) => (
                    <tr key={s._id}>
                      <td>
                        <strong>{s.tenantId?.name || 'Tenant'}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>/{s.tenantId?.slug}</div>
                      </td>
                      <td>
                        <strong>{s.planId?.name || 'Plan'}</strong>
                      </td>
                      <td>
                        <span style={{ textTransform: 'capitalize' }}>{s.billingCycle}</span>
                      </td>
                      <td>{formatDate(s.currentPeriodEnd)}</td>
                      <td>
                        <Badge status={s.status} />
                      </td>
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

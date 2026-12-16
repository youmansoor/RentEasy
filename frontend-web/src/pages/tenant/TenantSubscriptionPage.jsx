import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Crown, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { subscriptionService } from '../../services/subscriptionService';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantSubscriptionPage = () => {
  const { tenantSlug } = useParams();
  const { tenant } = useTenant();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    subscriptionService
      .getTenantSubscription(tenantSlug)
      .then((res) => setData(res.data))
      .catch((err) => setError(extractApiError(err, 'Failed to load subscription.')))
      .finally(() => setLoading(false));
  }, [tenantSlug]);

  if (loading) return <Spinner label="Verifying SaaS subscription tier..." />;

  const sub = data?.subscription;
  const usage = data?.usage || {};
  const invoices = data?.invoices || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 900 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Subscription & Limits</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Manage your RentEasy platform plan tier, fleet capacity, and SaaS billing records
        </p>
      </div>

      <ErrorBanner message={error} />

      {/* Plan Card */}
      <div className="card card-padded" style={{ backgroundColor: 'var(--tenant-soft)', borderColor: '#99f6e4' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: 'var(--tenant-accent)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Crown size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{sub?.planId?.name || 'SaaS Plan'}</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Billing Cycle: <strong style={{ textTransform: 'capitalize' }}>{sub?.billingCycle || 'Monthly'}</strong>
              </p>
            </div>
          </div>
          <Badge status={sub?.status || 'Active'} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginTop: 20 }}>
          <div className="card card-padded" style={{ backgroundColor: '#fff' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Vehicle Capacity</span>
            <p style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 4 }}>
              {usage.vehicleCount ?? 0} <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>/ {usage.maxVehicles ?? '∞'}</span>
            </p>
          </div>
          <div className="card card-padded" style={{ backgroundColor: '#fff' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Staff Members</span>
            <p style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 4 }}>
              {usage.staffCount ?? 0} <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>/ {usage.maxStaff ?? '∞'}</span>
            </p>
          </div>
          <div className="card card-padded" style={{ backgroundColor: '#fff' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Branch Locations</span>
            <p style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 4 }}>
              {usage.branchCount ?? 0} <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>/ {usage.maxBranches ?? '∞'}</span>
            </p>
          </div>
        </div>

        {sub?.currentPeriodEnd && (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 16 }}>
            Current billing cycle renews on <strong>{formatDate(sub.currentPeriodEnd)}</strong>.
          </p>
        )}
      </div>

      {/* Invoices */}
      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Platform Billing Invoices</h3>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Amount</th>
                <th>Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                    No SaaS invoices generated for this business yet.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv._id}>
                    <td><strong>{inv.invoiceNumber}</strong></td>
                    <td><strong>{formatCurrency(inv.amount, inv.currency)}</strong></td>
                    <td>{formatDate(inv.dueDate)}</td>
                    <td><Badge status={inv.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  Car,
  CalendarCheck,
  CreditCard,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
} from 'lucide-react';
import { platformService } from '../../services/platformService';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const PlatformDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = () => {
    setLoading(true);
    platformService
      .getDashboard()
      .then((res) => setData(res.data))
      .catch((err) => setError(extractApiError(err, 'Failed to load platform dashboard.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <Spinner label="Aggregating platform telemetry..." />;

  const stats = data?.stats || {};
  const pendingTenants = data?.pendingTenants || [];
  const tenantsByStatus = stats.tenantsByStatus || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Platform Overview</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            System-wide multi-tenant health, pending business registrations, and SaaS billing stats
          </p>
        </div>
        <Link to="/platform/tenants" className="btn btn-platform btn-sm">
          All Tenants
        </Link>
      </div>

      <ErrorBanner message={error} />

      {/* KPI Stats */}
      <div className="stats-grid">
        <StatCard
          title="Total Tenants"
          value={stats.totalTenants ?? 0}
          subtitle={`${tenantsByStatus.Active ?? 0} Active • ${tenantsByStatus.Pending ?? 0} Pending`}
          icon={Building2}
          accent="var(--platform-accent)"
        />
        <StatCard
          title="Global Users"
          value={stats.totalUsers ?? 0}
          subtitle="Customer & Staff identities"
          icon={Users}
          accent="var(--primary)"
        />
        <StatCard
          title="Active Subscriptions"
          value={stats.activeSubscriptions ?? 0}
          subtitle="SaaS billed tenants"
          icon={CreditCard}
          accent="var(--tenant-accent)"
        />
        <StatCard
          title="SaaS Revenue"
          value={formatCurrency(stats.platformRevenue, 'USD')}
          subtitle="Collected platform invoices"
          icon={DollarSign}
          accent="var(--success)"
        />
      </div>

      {/* Pending Tenants Review */}
      <div className="card">
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color="var(--warning)" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
              Pending Business Registrations ({pendingTenants.length})
            </h3>
          </div>
          <Link to="/platform/tenants?status=Pending" style={{ fontSize: '0.82rem', color: 'var(--platform-accent)', fontWeight: 600 }}>
            View All Pending →
          </Link>
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Business Name</th>
                <th>Slug</th>
                <th>Owner</th>
                <th>Registered Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingTenants.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    No businesses currently awaiting platform approval.
                  </td>
                </tr>
              ) : (
                pendingTenants.map((t) => (
                  <tr key={t._id}>
                    <td>
                      <strong>{t.name}</strong>
                    </td>
                    <td>
                      <code>{t.slug}</code>
                    </td>
                    <td>
                      <div>{t.ownerUserId?.fullName || 'Owner'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.ownerUserId?.email}</div>
                    </td>
                    <td>{formatDate(t.createdAt)}</td>
                    <td>
                      <Link to={`/platform/tenants/${t._id}`} className="btn btn-sm btn-platform">
                        Review Application
                      </Link>
                    </td>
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

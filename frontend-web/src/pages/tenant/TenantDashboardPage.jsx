import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Car,
  Users,
  CalendarCheck,
  CreditCard,
  Building2,
  Crown,
  CheckCircle2,
  AlertCircle,
  Eye,
  TrendingUp,
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { tenantService } from '../../services/tenantService';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantDashboardPage = () => {
  const { tenantSlug } = useParams();
  const { tenant, settings } = useTenant();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    tenantService
      .getDashboard(tenantSlug)
      .then((res) => {
        if (!isMounted) return;
        setData(res.data);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(extractApiError(err, 'Failed to load tenant dashboard.'));
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [tenantSlug]);

  if (loading) return <Spinner label="Loading business dashboard metrics..." />;

  const summary = data?.summary || {};
  const subscription = data?.subscription;
  const recentBookings = data?.recentBookings || [];
  const statusCounts = summary.bookingsByStatus || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Business Dashboard</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Overview of fleet operations, revenue, and active bookings for {tenant?.name}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to={`/admin/${tenantSlug}/vehicles`} className="btn btn-tenant btn-sm">
            Manage Fleet
          </Link>
          <Link to={`/admin/${tenantSlug}/bookings`} className="btn btn-secondary btn-sm">
            View Bookings
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} />

      {/* KPI Stats Grid */}
      <div className="stats-grid">
        <StatCard
          title="Total Vehicles"
          value={summary.totalVehicles ?? 0}
          subtitle={`${summary.availableVehicles ?? 0} currently available`}
          icon={Car}
          accent="var(--tenant-accent)"
        />
        <StatCard
          title="Total Customers"
          value={summary.customerCount ?? 0}
          subtitle="Registered memberships"
          icon={Users}
          accent="var(--primary)"
        />
        <StatCard
          title="Pending Bookings"
          value={statusCounts.Pending ?? 0}
          subtitle={`${statusCounts.Confirmed ?? 0} Confirmed`}
          icon={CalendarCheck}
          accent="var(--warning)"
        />
        <StatCard
          title="Rental Revenue"
          value={formatCurrency(summary.totalRentalRevenue, settings?.currency)}
          subtitle="Collected payments"
          icon={CreditCard}
          accent="var(--success)"
        />
      </div>

      {/* Subscription Status Banner */}
      {subscription && (
        <div
          className="card card-padded"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: 'var(--tenant-soft)',
            borderColor: '#99f6e4',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Crown size={24} color="var(--tenant-accent)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                Plan: {subscription.plan?.name || 'SaaS Plan'} • Status: <Badge status={subscription.status} />
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Fleet: {summary.totalVehicles} / {subscription.limits?.maxVehicles ?? '∞'} vehicles • Staff:{' '}
                {summary.staffCount} / {subscription.limits?.maxStaff ?? '∞'}
              </div>
            </div>
          </div>
          <Link to={`/admin/${tenantSlug}/subscription`} className="btn btn-sm btn-tenant">
            Subscription Details
          </Link>
        </div>
      )}

      {/* Recent Bookings Table */}
      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recent Booking Activity</h3>
          <Link to={`/admin/${tenantSlug}/bookings`} style={{ fontSize: '0.82rem', color: 'var(--tenant-accent)', fontWeight: 600 }}>
            All Bookings →
          </Link>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Customer</th>
                <th>Vehicle</th>
                <th>Dates</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    No bookings recorded yet.
                  </td>
                </tr>
              ) : (
                recentBookings.map((b) => (
                  <tr key={b._id}>
                    <td>
                      <strong>{b.bookingCode}</strong>
                    </td>
                    <td>{b.customerId?.fullName || '—'}</td>
                    <td>{b.vehicleId?.name || '—'}</td>
                    <td>
                      {formatDate(b.pickupDate)} → {formatDate(b.returnDate)}
                    </td>
                    <td>{formatCurrency(b.totalAmount, settings?.currency)}</td>
                    <td>
                      <Badge status={b.status} />
                    </td>
                    <td>
                      <Link to={`/admin/${tenantSlug}/bookings/${b._id}`} className="btn btn-sm btn-secondary">
                        <Eye size={13} /> View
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

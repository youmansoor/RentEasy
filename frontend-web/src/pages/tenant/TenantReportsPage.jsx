import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BarChart3, TrendingUp, DollarSign } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { tenantService } from '../../services/tenantService';
import { formatCurrency, extractApiError } from '../../utils/formatters';
import { StatCard } from '../../components/common/StatCard';
import { Spinner } from '../../components/common/Spinner';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantReportsPage = () => {
  const { tenantSlug } = useParams();
  const { settings } = useTenant();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    tenantService
      .getReports(tenantSlug)
      .then((res) => setData(res.data))
      .catch((err) => setError(extractApiError(err, 'Failed to load business reports.')))
      .finally(() => setLoading(false));
  }, [tenantSlug]);

  if (loading) return <Spinner label="Aggregating performance reports..." />;

  const bookingsByStatus = data?.bookingsByStatus || [];
  const paymentsByStatus = data?.paymentsByStatus || [];
  const topVehicles = data?.topVehicles || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Business Reports & Analytics</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Detailed breakdowns of booking volumes, revenue streams, and top-performing fleet assets
        </p>
      </div>

      <ErrorBanner message={error} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 20 }}>
        {/* Bookings Breakdown */}
        <div className="card card-padded">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={18} color="var(--tenant-accent)" /> Bookings by Status
          </h3>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Count</th>
                  <th>Total Value</th>
                </tr>
              </thead>
              <tbody>
                {bookingsByStatus.map((b) => (
                  <tr key={b._id}>
                    <td><strong>{b._id}</strong></td>
                    <td>{b.count}</td>
                    <td>{formatCurrency(b.totalBookingValue, settings?.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payments Breakdown */}
        <div className="card card-padded">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <DollarSign size={18} color="var(--success)" /> Payments by Status
          </h3>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Count</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {paymentsByStatus.map((p) => (
                  <tr key={p._id}>
                    <td><strong>{p._id}</strong></td>
                    <td>{p.count}</td>
                    <td>{formatCurrency(p.totalAmount, settings?.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Top Performing Vehicles */}
      <div className="card card-padded">
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <TrendingUp size={18} color="var(--primary)" /> Top Earning Fleet Vehicles
        </h3>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vehicle Name</th>
                <th>Plate</th>
                <th>Completed/Confirmed Bookings</th>
                <th>Revenue Generated</th>
              </tr>
            </thead>
            <tbody>
              {topVehicles.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                    No vehicle booking revenue recorded yet.
                  </td>
                </tr>
              ) : (
                topVehicles.map((v) => {
                  const vehDoc = v.vehicle?.[0];
                  return (
                    <tr key={v._id}>
                      <td><strong>{vehDoc?.name || 'Vehicle'}</strong></td>
                      <td><code>{vehDoc?.registrationNumber || '—'}</code></td>
                      <td>{v.bookingCount}</td>
                      <td><strong>{formatCurrency(v.revenue, settings?.currency)}</strong></td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

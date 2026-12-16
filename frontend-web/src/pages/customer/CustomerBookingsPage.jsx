import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarCheck, Eye, XCircle } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { bookingService } from '../../services/bookingService';
import { formatDate, formatCurrency, extractApiError } from '../../utils/formatters';
import { BOOKING_STATUSES } from '../../constants/enums';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const CustomerBookingsPage = () => {
  const { tenantSlug } = useParams();
  const { settings } = useTenant();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = () => {
    setLoading(true);
    setError('');
    const params = { page, limit: 10 };
    if (statusFilter) params.status = statusFilter;

    bookingService
      .listMyBookings(tenantSlug, params)
      .then((res) => {
        setBookings(res.data.bookings || []);
        setMeta(res.meta);
      })
      .catch((err) => {
        setError(extractApiError(err, 'Failed to load bookings.'));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, [tenantSlug, statusFilter, page]);

  return (
    <div className="container" style={{ padding: '32px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>My Bookings</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Track and manage your rental requests with this business
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            style={{ width: 'auto' }}
          >
            <option value="">All Statuses</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No bookings found"
          description="You haven't requested any vehicle rentals with this business yet."
          action={
            <Link to={`/t/${tenantSlug}/vehicles`} className="btn btn-primary">
              Explore Available Fleet
            </Link>
          }
        />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Vehicle</th>
                  <th>Dates</th>
                  <th>Duration</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td>
                      <strong>{b.bookingCode}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(b.createdAt)}</div>
                    </td>
                    <td>
                      <strong>{b.vehicleId?.name || 'Vehicle'}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.vehicleId?.registrationNumber}</div>
                    </td>
                    <td>
                      {formatDate(b.pickupDate)} → {formatDate(b.returnDate)}
                    </td>
                    <td>{b.rentalDays} Day(s)</td>
                    <td>
                      <strong>{formatCurrency(b.totalAmount, settings?.currency)}</strong>
                    </td>
                    <td>
                      <Badge status={b.status} />
                    </td>
                    <td>
                      <Link to={`/t/${tenantSlug}/bookings/${b._id}`} className="btn btn-sm btn-secondary">
                        <Eye size={14} /> Details
                      </Link>
                    </td>
                  </tr>
                ))}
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

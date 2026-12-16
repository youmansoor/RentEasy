import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CalendarCheck, Eye, CheckCircle2, XCircle, CheckSquare } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { bookingService } from '../../services/bookingService';
import { formatDate, formatCurrency, extractApiError } from '../../utils/formatters';
import { BOOKING_STATUSES } from '../../constants/enums';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantBookingsPage = () => {
  const { tenantSlug } = useParams();
  const { settings } = useTenant();
  const toast = useToast();

  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Reject modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadBookings = () => {
    setLoading(true);
    setError('');
    const params = { page, limit: 12 };
    if (statusFilter) params.status = statusFilter;

    bookingService
      .listAdminBookings(tenantSlug, params)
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

  const handleApprove = async (bookingId) => {
    try {
      await bookingService.approveBooking(tenantSlug, bookingId);
      toast.success('Booking approved (Confirmed).');
      loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to approve booking.'));
    }
  };

  const handleComplete = async (bookingId) => {
    try {
      await bookingService.completeBooking(tenantSlug, bookingId);
      toast.success('Booking marked as Completed.');
      loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to complete booking.'));
    }
  };

  const submitReject = async () => {
    setActionLoading(true);
    try {
      await bookingService.rejectBooking(tenantSlug, rejectTargetId, rejectReason);
      toast.success('Booking rejected.');
      setRejectModalOpen(false);
      loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to reject booking.'));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Booking Management</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Review customer reservations, approve schedules, and track vehicle returns
          </p>
        </div>

        <select
          className="form-select"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading reservations..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Customer</th>
                  <th>Vehicle</th>
                  <th>Dates</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No bookings found for the selected criteria.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr key={b._id}>
                      <td>
                        <strong>{b.bookingCode}</strong>
                      </td>
                      <td>
                        <div>{b.customerId?.fullName || 'Customer'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.customerId?.email}</div>
                      </td>
                      <td>
                        <div>{b.vehicleId?.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.vehicleId?.registrationNumber}</div>
                      </td>
                      <td>
                        {formatDate(b.pickupDate)} → {formatDate(b.returnDate)}
                      </td>
                      <td>
                        <strong>{formatCurrency(b.totalAmount, settings?.currency)}</strong>
                      </td>
                      <td>
                        <Badge status={b.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <Link to={`/admin/${tenantSlug}/bookings/${b._id}`} className="btn btn-sm btn-secondary">
                            <Eye size={13} />
                          </Link>
                          {b.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApprove(b._id)}
                                className="btn btn-sm btn-tenant"
                                title="Approve Booking"
                              >
                                <CheckCircle2 size={13} /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectTargetId(b._id);
                                  setRejectReason('');
                                  setRejectModalOpen(true);
                                }}
                                className="btn btn-sm btn-ghost"
                                style={{ color: 'var(--danger)' }}
                                title="Reject Booking"
                              >
                                <XCircle size={13} />
                              </button>
                            </>
                          )}
                          {b.status === 'Confirmed' && (
                            <button
                              type="button"
                              onClick={() => handleComplete(b._id)}
                              className="btn btn-sm btn-primary"
                              title="Mark Returned & Completed"
                            >
                              <CheckSquare size={13} /> Complete
                            </button>
                          )}
                        </div>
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

      {/* Reject Modal */}
      <Modal isOpen={rejectModalOpen} onClose={() => setRejectModalOpen(false)} title="Reject Booking Request">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Rejection Reason (optional)</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Vehicle undergoing unscheduled service, booking conflict..."
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setRejectModalOpen(false)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={submitReject} disabled={actionLoading}>
              {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

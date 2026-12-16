import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Car, User, CheckCircle2, XCircle, CheckSquare } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { bookingService } from '../../services/bookingService';
import { formatCurrency, formatDate, formatDateTime, extractApiError } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantBookingDetailPage = () => {
  const { tenantSlug, bookingId } = useParams();
  const { settings } = useTenant();
  const toast = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadBooking = () => {
    setLoading(true);
    bookingService
      .getBookingDetails(tenantSlug, bookingId)
      .then((res) => setBooking(res.data.booking))
      .catch((err) => setError(extractApiError(err, 'Failed to load booking.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBooking();
  }, [tenantSlug, bookingId]);

  const onApprove = async () => {
    try {
      await bookingService.approveBooking(tenantSlug, bookingId);
      toast.success('Booking approved.');
      loadBooking();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to approve booking.'));
    }
  };

  const onComplete = async () => {
    try {
      await bookingService.completeBooking(tenantSlug, bookingId);
      toast.success('Booking completed.');
      loadBooking();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to complete booking.'));
    }
  };

  const onReject = async () => {
    setActionLoading(true);
    try {
      await bookingService.rejectBooking(tenantSlug, bookingId, rejectReason);
      toast.success('Booking rejected.');
      setRejectModalOpen(false);
      loadBooking();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to reject booking.'));
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <Spinner label="Loading reservation details..." />;
  if (error || !booking) {
    return (
      <div>
        <ErrorBanner message={error || 'Booking not found.'} />
        <Link to={`/admin/${tenantSlug}/bookings`} className="btn btn-secondary">
          Back to Bookings
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 840 }}>
      <Link
        to={`/admin/${tenantSlug}/bookings`}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: 'var(--text-muted)' }}
      >
        <ArrowLeft size={15} /> Back to Bookings
      </Link>

      <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Booking Reference</span>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>{booking.bookingCode}</h1>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Created on {formatDateTime(booking.createdAt)}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Badge status={booking.status} />
            {booking.status === 'Pending' && (
              <>
                <button type="button" onClick={onApprove} className="btn btn-sm btn-tenant">
                  <CheckCircle2 size={14} /> Approve
                </button>
                <button type="button" onClick={() => setRejectModalOpen(true)} className="btn btn-sm btn-danger">
                  <XCircle size={14} /> Reject
                </button>
              </>
            )}
            {booking.status === 'Confirmed' && (
              <button type="button" onClick={onComplete} className="btn btn-sm btn-primary">
                <CheckSquare size={14} /> Mark Completed
              </button>
            )}
          </div>
        </div>

        {/* Customer & Vehicle Info */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          <div className="card card-padded" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <User size={16} /> Customer Details
            </h3>
            <p style={{ fontWeight: 700 }}>{booking.customerId?.fullName}</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{booking.customerId?.email}</p>
            {booking.customerId?.phone && (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{booking.customerId?.phone}</p>
            )}
          </div>

          <div className="card card-padded" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Car size={16} /> Vehicle Specification
            </h3>
            <p style={{ fontWeight: 700 }}>{booking.vehicleId?.name}</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {booking.vehicleId?.brand} {booking.vehicleId?.model}
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Plate: <code>{booking.vehicleId?.registrationNumber}</code>
            </p>
          </div>
        </div>

        {/* Rental Breakdown */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
          <div className="card card-padded">
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Pickup Date</span>
            <p style={{ fontWeight: 700, marginTop: 4 }}>{formatDate(booking.pickupDate)}</p>
          </div>
          <div className="card card-padded">
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Return Date</span>
            <p style={{ fontWeight: 700, marginTop: 4 }}>{formatDate(booking.returnDate)}</p>
          </div>
          <div className="card card-padded">
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Duration</span>
            <p style={{ fontWeight: 700, marginTop: 4 }}>{booking.rentalDays} Day(s)</p>
          </div>
          <div className="card card-padded">
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Server Total</span>
            <p style={{ fontWeight: 800, fontSize: '1.25rem', marginTop: 4, color: 'var(--tenant-accent)' }}>
              {formatCurrency(booking.totalAmount, settings?.currency)}
            </p>
          </div>
        </div>

        {booking.notes && (
          <div className="card card-padded">
            <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 4 }}>Customer Notes</h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{booking.notes}</p>
          </div>
        )}

        {booking.rejectionReason && (
          <div style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', padding: 12, borderRadius: 8, fontSize: '0.85rem' }}>
            <strong>Rejection Reason:</strong> {booking.rejectionReason}
          </div>
        )}
      </div>

      <Modal isOpen={rejectModalOpen} onClose={() => setRejectModalOpen(false)} title="Reject Booking">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Reason</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="State reason for customer records..."
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setRejectModalOpen(false)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={onReject} disabled={actionLoading}>
              {actionLoading ? 'Rejecting...' : 'Reject Booking'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

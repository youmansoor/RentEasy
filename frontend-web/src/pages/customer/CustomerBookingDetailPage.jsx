import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Car, Calendar, CreditCard, Star, AlertCircle, XCircle } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/paymentService';
import { reviewService } from '../../services/reviewService';
import { paymentRecordSchema, reviewSchema } from '../../validators/schemas';
import { formatCurrency, formatDate, formatDateTime, extractApiError } from '../../utils/formatters';
import { PAYMENT_METHODS } from '../../constants/enums';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const CustomerBookingDetailPage = () => {
  const { tenantSlug, bookingId } = useParams();
  const { settings } = useTenant();
  const toast = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const loadBooking = () => {
    setLoading(true);
    setError('');
    bookingService
      .getBookingDetails(tenantSlug, bookingId)
      .then((res) => {
        setBooking(res.data.booking);
      })
      .catch((err) => {
        setError(extractApiError(err, 'Failed to load booking details.'));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBooking();
  }, [tenantSlug, bookingId]);

  // Payment form
  const {
    register: regPayment,
    handleSubmit: handlePaymentSubmit,
    reset: resetPayment,
    formState: { errors: paymentErrors, isSubmitting: isPaymentSubmitting },
  } = useForm({
    resolver: zodResolver(paymentRecordSchema),
    defaultValues: {
      currency: settings?.currency || 'USD',
      paymentMethod: 'Bank Transfer',
    },
  });

  // Review form
  const {
    register: regReview,
    handleSubmit: handleReviewSubmit,
    reset: resetReview,
    formState: { errors: reviewErrors, isSubmitting: isReviewSubmitting },
  } = useForm({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5 },
  });

  const onCancel = async () => {
    setActionLoading(true);
    try {
      await bookingService.cancelBooking(tenantSlug, bookingId, cancelReason);
      toast.success('Booking cancelled successfully.');
      setCancelModalOpen(false);
      loadBooking();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to cancel booking.'));
    } finally {
      setActionLoading(false);
    }
  };

  const onSubmitPayment = async (values) => {
    try {
      await paymentService.createPayment(tenantSlug, {
        bookingId,
        amount: values.amount,
        currency: values.currency || settings?.currency || 'USD',
        paymentMethod: values.paymentMethod,
        transactionReference: values.transactionReference || '',
        notes: values.notes || '',
      });
      toast.success('Payment submitted and pending staff verification.');
      setPaymentModalOpen(false);
      resetPayment();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to record payment.'));
    }
  };

  const onSubmitReview = async (values) => {
    try {
      await reviewService.submitReview(tenantSlug, {
        bookingId,
        rating: values.rating,
        comment: values.comment || '',
      });
      toast.success('Thank you! Your review has been submitted.');
      setReviewModalOpen(false);
      resetReview();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to submit review.'));
    }
  };

  if (loading) return <Spinner label="Loading booking details..." />;
  if (error || !booking) {
    return (
      <div className="container" style={{ padding: '60px 20px', maxWidth: 540 }}>
        <ErrorBanner message={error || 'Booking not found'} />
        <Link to={`/t/${tenantSlug}/bookings`} className="btn btn-secondary">
          Back to Bookings
        </Link>
      </div>
    );
  }

  const canCancel = ['Pending', 'Confirmed'].includes(booking.status);
  const canReview = booking.status === 'Completed';

  return (
    <div className="container" style={{ padding: '32px 20px', maxWidth: 840 }}>
      <Link
        to={`/t/${tenantSlug}/bookings`}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 18 }}
      >
        <ArrowLeft size={15} /> Back to My Bookings
      </Link>

      <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Booking Reference</span>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>{booking.bookingCode}</h1>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Requested on {formatDateTime(booking.createdAt)}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Badge status={booking.status} />
            {canCancel && (
              <button type="button" onClick={() => setCancelModalOpen(true)} className="btn btn-sm btn-danger">
                <XCircle size={14} /> Cancel Booking
              </button>
            )}
          </div>
        </div>

        {/* Vehicle Information */}
        <div className="card card-padded" style={{ backgroundColor: 'var(--bg-subtle)' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Car size={16} /> Reserved Vehicle
          </h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <p style={{ fontWeight: 700, fontSize: '1.1rem' }}>{booking.vehicleId?.name}</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {booking.vehicleId?.brand} {booking.vehicleId?.model} • Reg: {booking.vehicleId?.registrationNumber}
              </p>
            </div>
            <Link to={`/t/${tenantSlug}/vehicles/${booking.vehicleId?._id}`} className="btn btn-sm btn-secondary">
              View Vehicle Spec
            </Link>
          </div>
        </div>

        {/* Rental Details */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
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
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Total Amount</span>
            <p style={{ fontWeight: 800, fontSize: '1.25rem', marginTop: 4, color: 'var(--primary)' }}>
              {formatCurrency(booking.totalAmount, settings?.currency)}
            </p>
          </div>
        </div>

        {booking.rejectionReason && (
          <div style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', padding: 12, borderRadius: 8, fontSize: '0.85rem' }}>
            <strong>Rejection Reason:</strong> {booking.rejectionReason}
          </div>
        )}

        {booking.cancellationReason && (
          <div style={{ backgroundColor: 'var(--neutral-bg)', color: 'var(--text-secondary)', padding: 12, borderRadius: 8, fontSize: '0.85rem' }}>
            <strong>Cancellation Reason:</strong> {booking.cancellationReason}
          </div>
        )}

        {/* Actions Bar */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
          {booking.status === 'Confirmed' && (
            <button type="button" onClick={() => setPaymentModalOpen(true)} className="btn btn-primary">
              <CreditCard size={16} /> Record Payment
            </button>
          )}

          {canReview && (
            <button type="button" onClick={() => setReviewModalOpen(true)} className="btn btn-secondary">
              <Star size={16} /> Leave a Review
            </button>
          )}
        </div>
      </div>

      {/* Cancel Modal */}
      <Modal isOpen={cancelModalOpen} onClose={() => setCancelModalOpen(false)} title="Cancel Booking Request">
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
          Are you sure you want to cancel booking <strong>{booking.bookingCode}</strong>?
        </p>
        <div className="form-group" style={{ marginBottom: 18 }}>
          <label className="form-label">Reason for cancellation (optional)</label>
          <textarea
            rows={3}
            className="form-textarea"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Change of plans, found alternate vehicle, etc..."
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={() => setCancelModalOpen(false)}>
            Close
          </button>
          <button type="button" className="btn btn-danger" onClick={onCancel} disabled={actionLoading}>
            {actionLoading ? 'Cancelling...' : 'Confirm Cancellation'}
          </button>
        </div>
      </Modal>

      {/* Payment Record Modal */}
      <Modal isOpen={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} title="Submit Payment Record">
        <form onSubmit={handlePaymentSubmit(onSubmitPayment)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Amount</label>
            <input type="number" step="0.01" className="form-input" {...regPayment('amount')} defaultValue={booking.totalAmount} />
            {paymentErrors.amount && <span className="form-error">{paymentErrors.amount.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Payment Method</label>
            <select className="form-select" {...regPayment('paymentMethod')}>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Transaction Reference (e.g. Bank slip, wire ref)</label>
            <input className="form-input" {...regPayment('transactionReference')} placeholder="REF-89472" />
          </div>

          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea rows={2} className="form-textarea" {...regPayment('notes')} placeholder="Paid via online banking..." />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setPaymentModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={isPaymentSubmitting}>
              {isPaymentSubmitting ? 'Submitting...' : 'Submit Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal isOpen={reviewModalOpen} onClose={() => setReviewModalOpen(false)} title="Rate Your Experience">
        <form onSubmit={handleReviewSubmit(onSubmitReview)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Rating (1 to 5 Stars)</label>
            <select className="form-select" {...regReview('rating')}>
              <option value={5}>★★★★★ - 5 Stars (Excellent)</option>
              <option value={4}>★★★★☆ - 4 Stars (Good)</option>
              <option value={3}>★★★☆☆ - 3 Stars (Average)</option>
              <option value={2}>★★☆☆☆ - 2 Stars (Poor)</option>
              <option value={1}>★☆☆☆☆ - 1 Star (Terrible)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Feedback / Comments</label>
            <textarea rows={4} className="form-textarea" {...regReview('comment')} placeholder="Share your experience with this vehicle and rental agency..." />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setReviewModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={isReviewSubmitting}>
              {isReviewSubmitting ? 'Submitting...' : 'Post Review'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

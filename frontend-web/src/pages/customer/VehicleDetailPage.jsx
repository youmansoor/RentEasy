import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Car,
  Fuel,
  Gauge,
  Users,
  CalendarCheck,
  Star,
  MapPin,
  FileText,
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { vehicleService } from '../../services/vehicleService';
import { bookingService } from '../../services/bookingService';
import { reviewService } from '../../services/reviewService';
import { bookingSchema } from '../../validators/schemas';
import {
  formatCurrency,
  formatDate,
  resolveAssetUrl,
  estimateRentalDays,
  extractApiError,
} from '../../utils/formatters';
import { Spinner } from '../../components/common/Spinner';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { EmptyState } from '../../components/common/EmptyState';

export const VehicleDetailPage = () => {
  const { tenantSlug, vehicleId } = useParams();
  const { settings } = useTenant();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [bookingError, setBookingError] = useState('');
  const [pageError, setPageError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(bookingSchema),
  });

  const pickupDateWatch = watch('pickupDate');
  const returnDateWatch = watch('returnDate');
  const estimatedDays = estimateRentalDays(pickupDateWatch, returnDateWatch);
  const estimatedTotal = vehicle ? Number((estimatedDays * vehicle.dailyPrice).toFixed(2)) : 0;

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setPageError('');

    Promise.all([
      vehicleService.getVehicle(tenantSlug, vehicleId),
      reviewService.listVehicleReviews(tenantSlug, vehicleId),
    ])
      .then(([vehRes, revRes]) => {
        if (!isMounted) return;
        setVehicle(vehRes.data.vehicle);
        setReviews(revRes.data.reviews || []);
      })
      .catch((err) => {
        if (!isMounted) return;
        setPageError(extractApiError(err, 'Failed to load vehicle details.'));
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [tenantSlug, vehicleId]);

  const onBook = async (values) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/t/${tenantSlug}/vehicles/${vehicleId}` } });
      return;
    }
    setBookingError('');
    try {
      const res = await bookingService.createBooking(tenantSlug, {
        vehicleId,
        pickupDate: new Date(values.pickupDate).toISOString(),
        returnDate: new Date(values.returnDate).toISOString(),
        notes: values.notes || '',
      });
      toast.success(`Booking request submitted! Reference: ${res.data.booking?.bookingCode}`);
      navigate(`/t/${tenantSlug}/bookings/${res.data.booking?._id}`);
    } catch (err) {
      setBookingError(extractApiError(err, 'Could not complete booking request.'));
    }
  };

  if (loading) return <Spinner label="Loading vehicle specifications..." />;
  if (pageError || !vehicle) {
    return (
      <div className="container" style={{ padding: '60px 20px', maxWidth: 540 }}>
        <EmptyState
          icon={AlertCircle}
          title="Vehicle Unavailable"
          description={pageError || 'The requested vehicle could not be loaded.'}
          action={
            <Link to={`/t/${tenantSlug}/vehicles`} className="btn btn-primary">
              Back to Fleet
            </Link>
          }
        />
      </div>
    );
  }

  const images = vehicle.images || [];

  return (
    <div className="container" style={{ padding: '32px 20px' }}>
      <Link
        to={`/t/${tenantSlug}/vehicles`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          fontSize: '0.85rem',
          color: 'var(--text-muted)',
          marginBottom: 18,
        }}
      >
        <ArrowLeft size={15} /> Back to Vehicles
      </Link>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32 }} className="responsive-split">
        {/* Left Column: Visuals & Specs */}
        <div>
          {/* Main Gallery */}
          <div
            className="card"
            style={{
              height: 380,
              overflow: 'hidden',
              position: 'relative',
              background: '#0f172a',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            {images.length > 0 ? (
              <img
                src={resolveAssetUrl(images[activeImageIndex]?.url)}
                alt={vehicle.name}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                <Car size={64} />
              </div>
            )}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))}
                  style={{
                    position: 'absolute',
                    left: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(15, 23, 42, 0.7)',
                    color: '#fff',
                    borderRadius: 999,
                    padding: 8,
                  }}
                  aria-label="Previous image"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setActiveImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(15, 23, 42, 0.7)',
                    color: '#fff',
                    borderRadius: 999,
                    padding: 8,
                  }}
                  aria-label="Next image"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div style={{ display: 'flex', gap: 10, marginTop: 12, overflowX: 'auto', paddingBottom: 6 }}>
              {images.map((img, idx) => (
                <button
                  key={img._id || idx}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  style={{
                    width: 72,
                    height: 52,
                    borderRadius: 8,
                    overflow: 'hidden',
                    border: idx === activeImageIndex ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                    padding: 0,
                    cursor: 'pointer',
                    background: '#fff',
                    flexShrink: 0,
                  }}
                >
                  <img src={resolveAssetUrl(img.url)} alt="Thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}

          {/* Specs & Description */}
          <div style={{ marginTop: 28 }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{vehicle.name}</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: 4 }}>
              {vehicle.brand} {vehicle.model} {vehicle.year ? `• Year ${vehicle.year}` : ''} • Category: {vehicle.categoryId?.name}
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: 12,
                marginTop: 20,
              }}
            >
              <div className="card card-padded" style={{ padding: 14 }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Transmission</span>
                <p style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <Gauge size={16} /> {vehicle.transmission}
                </p>
              </div>
              <div className="card card-padded" style={{ padding: 14 }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Fuel Type</span>
                <p style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <Fuel size={16} /> {vehicle.fuelType}
                </p>
              </div>
              <div className="card card-padded" style={{ padding: 14 }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Seats</span>
                <p style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <Users size={16} /> {vehicle.seatingCapacity}
                </p>
              </div>
              {vehicle.branchId && (
                <div className="card card-padded" style={{ padding: 14 }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Pickup Branch</span>
                  <p style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <MapPin size={16} /> {vehicle.branchId.name}
                  </p>
                </div>
              )}
            </div>

            {vehicle.description && (
              <div style={{ marginTop: 24 }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 8 }}>About this Vehicle</h3>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{vehicle.description}</p>
              </div>
            )}

            {settings?.bookingTerms && (
              <div className="card card-padded" style={{ marginTop: 24, backgroundColor: 'var(--bg-subtle)' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <FileText size={16} /> Business Rental Terms
                </h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{settings.bookingTerms}</p>
              </div>
            )}

            {/* Customer Reviews */}
            <div style={{ marginTop: 32 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                  Customer Reviews ({reviews.length})
                </h3>
                {vehicle.averageRating > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                    <Star size={16} fill="#facc15" color="#facc15" />
                    <span>{vehicle.averageRating.toFixed(1)} / 5</span>
                  </div>
                )}
              </div>

              {reviews.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  No published reviews yet for this vehicle.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {reviews.map((r) => (
                    <div key={r._id} className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{r.customerId?.fullName || 'Customer'}</span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{formatDate(r.createdAt)}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 2 }}>
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            size={14}
                            fill={i < r.rating ? '#facc15' : 'transparent'}
                            color={i < r.rating ? '#facc15' : '#cbd5e1'}
                          />
                        ))}
                      </div>
                      {r.comment && <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 4 }}>{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Booking Card */}
        <div>
          <div className="card card-padded" style={{ position: 'sticky', top: 90 }}>
            <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 16, marginBottom: 16 }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Daily Rate</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: '1.85rem', fontWeight: 800 }}>
                  {formatCurrency(vehicle.dailyPrice, settings?.currency)}
                </span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>/ day</span>
              </div>
            </div>

            <ErrorBanner message={bookingError} />

            <form onSubmit={handleSubmit(onBook)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Pickup Date</label>
                <input type="date" className="form-input" {...register('pickupDate')} min={new Date().toISOString().split('T')[0]} />
                {errors.pickupDate && <span className="form-error">{errors.pickupDate.message}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Return Date</label>
                <input type="date" className="form-input" {...register('returnDate')} min={pickupDateWatch || new Date().toISOString().split('T')[0]} />
                {errors.returnDate && <span className="form-error">{errors.returnDate.message}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Special Requests / Notes</label>
                <textarea rows={2} className="form-textarea" {...register('notes')} placeholder="Optional note for rental staff..." />
              </div>

              {estimatedDays > 0 && (
                <div
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Estimated Duration:</span>
                    <strong>{estimatedDays} day(s)</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Estimated Total:</span>
                    <strong>{formatCurrency(estimatedTotal, settings?.currency)}</strong>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    *Backend server is the final authority for availability and final charges.
                  </span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={isSubmitting || !vehicle.isAvailable}
                style={{ width: '100%', marginTop: 6 }}
              >
                <CalendarCheck size={18} />
                {isSubmitting ? 'Submitting Request...' : vehicle.isAvailable ? 'Book This Vehicle' : 'Vehicle Unavailable'}
              </button>

              {!isAuthenticated && (
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  You will be prompted to sign in or create an account to finalize your booking.
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

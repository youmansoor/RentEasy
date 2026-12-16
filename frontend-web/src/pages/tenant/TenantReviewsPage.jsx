import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MessageSquare, Star, EyeOff, Check } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { reviewService } from '../../services/reviewService';
import { formatDate, extractApiError } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantReviewsPage = () => {
  const { tenantSlug } = useParams();
  const { userRole } = useTenant();
  const toast = useToast();

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isAdminOrOwner = ['owner', 'admin'].includes(userRole);

  const loadReviews = () => {
    setLoading(true);
    reviewService
      .listReviews(tenantSlug)
      .then((res) => setReviews(res.data.reviews || []))
      .catch((err) => setError(extractApiError(err, 'Failed to load reviews.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReviews();
  }, [tenantSlug]);

  const moderate = async (reviewId, status) => {
    try {
      await reviewService.moderateReview(tenantSlug, reviewId, { status });
      toast.success(`Review marked as ${status}.`);
      loadReviews();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to moderate review.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Customer Reviews</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Monitor vehicle ratings and moderate public feedback
        </p>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading customer reviews..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Customer</th>
                  <th>Rating</th>
                  <th>Comment</th>
                  <th>Date</th>
                  <th>Status</th>
                  {isAdminOrOwner && <th>Moderation</th>}
                </tr>
              </thead>
              <tbody>
                {reviews.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No reviews submitted yet.
                    </td>
                  </tr>
                ) : (
                  reviews.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <strong>{r.vehicleId?.name || 'Vehicle'}</strong>
                      </td>
                      <td>{r.customerId?.fullName || 'Customer'}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                          <Star size={14} fill="#facc15" color="#facc15" /> {r.rating} / 5
                        </div>
                      </td>
                      <td style={{ maxWidth: 300 }}>
                        <span style={{ fontSize: '0.85rem' }}>{r.comment || '—'}</span>
                      </td>
                      <td>{formatDate(r.createdAt)}</td>
                      <td>
                        <Badge status={r.status} />
                      </td>
                      {isAdminOrOwner && (
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {r.status !== 'Published' && (
                              <button
                                type="button"
                                onClick={() => moderate(r._id, 'Published')}
                                className="btn btn-sm btn-tenant"
                                title="Publish Review"
                              >
                                <Check size={13} /> Publish
                              </button>
                            )}
                            {r.status === 'Published' && (
                              <button
                                type="button"
                                onClick={() => moderate(r._id, 'Hidden')}
                                className="btn btn-sm btn-secondary"
                                title="Hide Review"
                              >
                                <EyeOff size={13} /> Hide
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

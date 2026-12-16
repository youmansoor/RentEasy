import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CreditCard, Check, X } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { paymentService } from '../../services/paymentService';
import { formatCurrency, formatDateTime, extractApiError } from '../../utils/formatters';
import { PAYMENT_STATUSES } from '../../constants/enums';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantPaymentsPage = () => {
  const { tenantSlug } = useParams();
  const { settings } = useTenant();
  const toast = useToast();

  const [payments, setPayments] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPayments = () => {
    setLoading(true);
    paymentService
      .listTenantPayments(tenantSlug, { page, limit: 12 })
      .then((res) => {
        setPayments(res.data.payments || []);
        setMeta(res.meta);
      })
      .catch((err) => setError(extractApiError(err, 'Failed to load payments.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPayments();
  }, [tenantSlug, page]);

  const updateStatus = async (paymentId, status) => {
    try {
      await paymentService.updatePaymentStatus(tenantSlug, paymentId, { status });
      toast.success(`Payment status set to ${status}.`);
      loadPayments();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update payment status.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Rental Payments</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Review and verify manual customer rental payment records
        </p>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading payment entries..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Booking Ref</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No rental payments recorded.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <strong>{p.bookingId?.bookingCode || '—'}</strong>
                      </td>
                      <td>{p.customerId?.fullName || 'Customer'}</td>
                      <td>
                        <strong>{formatCurrency(p.amount, p.currency || settings?.currency)}</strong>
                      </td>
                      <td>{p.paymentMethod}</td>
                      <td>{p.transactionReference || '—'}</td>
                      <td>
                        <Badge status={p.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {p.status !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => updateStatus(p._id, 'Paid')}
                              className="btn btn-sm btn-tenant"
                              title="Mark Paid"
                            >
                              <Check size={13} /> Mark Paid
                            </button>
                          )}
                          {p.status === 'Paid' && (
                            <button
                              type="button"
                              onClick={() => updateStatus(p._id, 'Refunded')}
                              className="btn btn-sm btn-secondary"
                              title="Mark Refunded"
                            >
                              Refund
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
    </div>
  );
};

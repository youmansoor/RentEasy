import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { paymentService } from '../../services/paymentService';
import { formatCurrency, formatDateTime, extractApiError } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const CustomerPaymentsPage = () => {
  const { tenantSlug } = useParams();
  const { settings } = useTenant();
  const [payments, setPayments] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    paymentService
      .listMyPayments(tenantSlug, { page, limit: 10 })
      .then((res) => {
        setPayments(res.data.payments || []);
        setMeta(res.meta);
      })
      .catch((err) => {
        setError(extractApiError(err, 'Failed to load payments.'));
      })
      .finally(() => setLoading(false));
  }, [tenantSlug, page]);

  return (
    <div className="container" style={{ padding: '32px 20px' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Payment Records</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Review your rental payment transaction history with this business
        </p>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading payments..." />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payments recorded"
          description="You do not have any payment records on file with this business."
        />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Booking Ref</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <strong>{p.bookingId?.bookingCode || '—'}</strong>
                    </td>
                    <td>
                      <strong>{formatCurrency(p.amount, p.currency || settings?.currency)}</strong>
                    </td>
                    <td>{p.paymentMethod}</td>
                    <td>{p.transactionReference || '—'}</td>
                    <td>
                      <Badge status={p.status} />
                    </td>
                    <td>{formatDateTime(p.createdAt)}</td>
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

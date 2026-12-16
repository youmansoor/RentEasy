import { useEffect, useState } from 'react';
import { FileSpreadsheet, Check, Ban } from 'lucide-react';
import { platformService } from '../../services/platformService';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const PlatformInvoicesPage = () => {
  const toast = useToast();
  const [invoices, setInvoices] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInvoices = () => {
    setLoading(true);
    platformService
      .listInvoices({ page, limit: 12 })
      .then((res) => {
        setInvoices(res.data.invoices || []);
        setMeta(res.meta);
      })
      .catch((err) => setError(extractApiError(err, 'Failed to load invoices.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInvoices();
  }, [page]);

  const updateStatus = async (invoiceId, status) => {
    try {
      await platformService.updateInvoiceStatus(invoiceId, { status });
      toast.success(`Invoice marked ${status}.`);
      loadInvoices();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update invoice status.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Platform Billing Invoices</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Track and reconcile SaaS platform subscription invoices across all tenants
        </p>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading billing invoices..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Tenant</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No platform invoices on record.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv._id}>
                      <td>
                        <strong>{inv.invoiceNumber}</strong>
                      </td>
                      <td>
                        <div>{inv.tenantId?.name || 'Tenant'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>/{inv.tenantId?.slug}</div>
                      </td>
                      <td>
                        <strong>{formatCurrency(inv.amount, inv.currency)}</strong>
                      </td>
                      <td>{formatDate(inv.dueDate)}</td>
                      <td>
                        <Badge status={inv.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {inv.status !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => updateStatus(inv._id, 'Paid')}
                              className="btn btn-sm btn-platform"
                              title="Mark Paid"
                            >
                              <Check size={13} /> Mark Paid
                            </button>
                          )}
                          {inv.status !== 'Void' && inv.status !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => updateStatus(inv._id, 'Void')}
                              className="btn btn-sm btn-ghost"
                              style={{ color: 'var(--danger)' }}
                              title="Void Invoice"
                            >
                              <Ban size={13} /> Void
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

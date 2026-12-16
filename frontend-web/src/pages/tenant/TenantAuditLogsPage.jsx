import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { tenantService } from '../../services/tenantService';
import { formatDateTime, extractApiError } from '../../utils/formatters';
import { Spinner } from '../../components/common/Spinner';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantAuditLogsPage = () => {
  const { tenantSlug } = useParams();
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    tenantService
      .getAuditLogs(tenantSlug, { page, limit: 15 })
      .then((res) => {
        setLogs(res.data.auditLogs || []);
        setMeta(res.meta);
      })
      .catch((err) => setError(extractApiError(err, 'Failed to load audit logs.')))
      .finally(() => setLoading(false));
  }, [tenantSlug, page]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Audit Logs</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Immutable ledger of actions, security events, and modifications within this business
        </p>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading audit records..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Resource</th>
                  <th>Actor ID</th>
                  <th>IP Address</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No audit events recorded.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id}>
                      <td>
                        <strong>{log.action}</strong>
                      </td>
                      <td>
                        {log.resourceType} {log.resourceId ? `(${log.resourceId.slice(-6)})` : ''}
                      </td>
                      <td>
                        <code>{log.actorId ? log.actorId.slice(-6) : 'system'}</code>
                      </td>
                      <td>{log.ipAddress || '—'}</td>
                      <td>{formatDateTime(log.createdAt)}</td>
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

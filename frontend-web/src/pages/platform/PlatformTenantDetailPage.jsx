import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Building2, User, Crown, CheckCircle2, XCircle, AlertTriangle, Play } from 'lucide-react';
import { platformService } from '../../services/platformService';
import { formatCurrency, formatDate, formatDateTime, extractApiError } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const PlatformTenantDetailPage = () => {
  const { tenantId } = useParams();
  const toast = useToast();

  const [tenant, setTenant] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Approval modal
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [trialDays, setTrialDays] = useState(14);
  const [actionLoading, setActionLoading] = useState(false);

  // Reject / Suspend modal
  const [reasonModal, setReasonModal] = useState({ open: false, action: null });
  const [reasonText, setReasonText] = useState('');

  const loadTenant = () => {
    setLoading(true);
    setError('');
    Promise.all([
      platformService.getTenantDetails(tenantId),
      platformService.listPlans(),
    ])
      .then(([tRes, pRes]) => {
        setTenant(tRes.data.tenant);
        const activePlans = pRes.data.plans || [];
        setPlans(activePlans);
        if (activePlans.length > 0) setSelectedPlanId(activePlans[0]._id);
      })
      .catch((err) => setError(extractApiError(err, 'Failed to load tenant details.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTenant();
  }, [tenantId]);

  const onApprove = async () => {
    setActionLoading(true);
    try {
      await platformService.approveTenant(tenantId, {
        planId: selectedPlanId || undefined,
        billingCycle,
        trialDays: Number(trialDays),
      });
      toast.success('Tenant approved successfully!');
      setApproveModalOpen(false);
      loadTenant();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to approve tenant.'));
    } finally {
      setActionLoading(false);
    }
  };

  const onConfirmReasonAction = async () => {
    setActionLoading(true);
    try {
      if (reasonModal.action === 'reject') {
        await platformService.rejectTenant(tenantId, reasonText);
        toast.success('Tenant registration rejected.');
      } else if (reasonModal.action === 'suspend') {
        await platformService.suspendTenant(tenantId, reasonText);
        toast.success('Tenant suspended.');
      }
      setReasonModal({ open: false, action: null });
      loadTenant();
    } catch (err) {
      toast.error(extractApiError(err, 'Action failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  const onActivate = async () => {
    try {
      await platformService.activateTenant(tenantId);
      toast.success('Tenant reactivated.');
      loadTenant();
    } catch (err) {
      toast.error(extractApiError(err, 'Reactivation failed.'));
    }
  };

  if (loading) return <Spinner label="Loading tenant profile..." />;
  if (error || !tenant) {
    return (
      <div>
        <ErrorBanner message={error || 'Tenant not found.'} />
        <Link to="/platform/tenants" className="btn btn-secondary">
          Back to Tenants
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 900 }}>
      <Link
        to="/platform/tenants"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: 'var(--text-muted)' }}
      >
        <ArrowLeft size={15} /> Back to Tenants
      </Link>

      <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Tenant ID: {tenant._id}</span>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>{tenant.name}</h1>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Slug: <code>/{tenant.slug}</code> • Business Code: <strong>{tenant.businessCode}</strong>
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Badge status={tenant.status} />
            {tenant.status === 'Pending' && (
              <>
                <button type="button" onClick={() => setApproveModalOpen(true)} className="btn btn-sm btn-platform">
                  <CheckCircle2 size={14} /> Approve Tenant
                </button>
                <button
                  type="button"
                  onClick={() => setReasonModal({ open: true, action: 'reject' })}
                  className="btn btn-sm btn-danger"
                >
                  <XCircle size={14} /> Reject
                </button>
              </>
            )}
            {tenant.status === 'Active' && (
              <button
                type="button"
                onClick={() => setReasonModal({ open: true, action: 'suspend' })}
                className="btn btn-sm btn-danger"
              >
                <AlertTriangle size={14} /> Suspend
              </button>
            )}
            {tenant.status === 'Suspended' && (
              <button type="button" onClick={onActivate} className="btn btn-sm btn-platform">
                <Play size={14} /> Reactivate
              </button>
            )}
          </div>
        </div>

        {/* Business Info & Owner Info */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          <div className="card card-padded" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={16} /> Contact Details
            </h3>
            <p style={{ fontSize: '0.85rem' }}>Email: {tenant.email}</p>
            <p style={{ fontSize: '0.85rem' }}>Phone: {tenant.phone || '—'}</p>
            <p style={{ fontSize: '0.85rem' }}>Location: {[tenant.address, tenant.city, tenant.country].filter(Boolean).join(', ') || '—'}</p>
          </div>

          <div className="card card-padded" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <User size={16} /> Owner Account
            </h3>
            <p style={{ fontWeight: 700 }}>{tenant.ownerUserId?.fullName || 'Owner'}</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{tenant.ownerUserId?.email}</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Phone: {tenant.ownerUserId?.phone || '—'}</p>
          </div>
        </div>

        {tenant.rejectionReason && (
          <div style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', padding: 12, borderRadius: 8, fontSize: '0.85rem' }}>
            <strong>Rejection Reason:</strong> {tenant.rejectionReason}
          </div>
        )}

        {tenant.suspensionReason && (
          <div style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', padding: 12, borderRadius: 8, fontSize: '0.85rem' }}>
            <strong>Suspension Reason:</strong> {tenant.suspensionReason}
          </div>
        )}
      </div>

      {/* Approve Modal */}
      <Modal isOpen={approveModalOpen} onClose={() => setApproveModalOpen(false)} title="Approve Business Onboarding">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Assign Subscription Plan</label>
            <select className="form-select" value={selectedPlanId} onChange={(e) => setSelectedPlanId(e.target.value)}>
              {plans.map((p) => (
                <option key={p._id} value={p._id}>{p.name} ({formatCurrency(p.monthlyPrice, p.currency)}/mo)</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Billing Cycle</label>
            <select className="form-select" value={billingCycle} onChange={(e) => setBillingCycle(e.target.value)}>
              <option value="monthly">Monthly</option>
              <option value="annual">Annual</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Trial Period Days</label>
            <input type="number" min={0} max={90} className="form-input" value={trialDays} onChange={(e) => setTrialDays(e.target.value)} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setApproveModalOpen(false)}>Cancel</button>
            <button type="button" className="btn btn-platform" onClick={onApprove} disabled={actionLoading}>
              {actionLoading ? 'Approving...' : 'Confirm Approval'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Reason Modal (Reject / Suspend) */}
      <Modal
        isOpen={reasonModal.open}
        onClose={() => setReasonModal({ open: false, action: null })}
        title={reasonModal.action === 'reject' ? 'Reject Tenant Registration' : 'Suspend Tenant Business'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Reason</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="State rationale for records..."
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setReasonModal({ open: false, action: null })}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={onConfirmReasonAction} disabled={actionLoading}>
              {actionLoading ? 'Processing...' : 'Confirm Action'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

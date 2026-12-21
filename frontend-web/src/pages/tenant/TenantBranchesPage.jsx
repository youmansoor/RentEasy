import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { MapPin, Plus, Edit, Trash2 } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { branchService } from '../../services/branchService';
import { extractApiError } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantBranchesPage = () => {
  const { tenantSlug } = useParams();
  const { userRole } = useTenant();
  const toast = useToast();

  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null });

  const isAdminOrOwner = ['owner', 'admin'].includes(userRole);

  const loadBranches = () => {
    setLoading(true);
    branchService
      .listBranches(tenantSlug)
      .then((res) => setBranches(res.data.branches || []))
      .catch((err) => setError(extractApiError(err, 'Failed to load branches.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBranches();
  }, [tenantSlug]);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const openCreate = () => {
    setEditingBranch(null);
    reset({
      name: '',
      code: '',
      street: '',
      city: '',
      state: '',
      country: '',
      postalCode: '',
      phone: '',
      email: '',
      managerName: '',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (br) => {
    setEditingBranch(br);
    reset({
      name: br.name,
      code: br.code || '',
      street: br.address?.street || '',
      city: br.address?.city || '',
      state: br.address?.state || '',
      country: br.address?.country || '',
      postalCode: br.address?.postalCode || '',
      phone: br.contact?.phone || '',
      email: br.contact?.email || '',
      managerName: br.contact?.managerName || '',
      status: br.status || 'Active',
    });
    setModalOpen(true);
  };

  const onSave = async (values) => {
    try {
      const payload = {
        name: values.name,
        code: values.code || '',
        address: {
          street: values.street || '',
          city: values.city || '',
          state: values.state || '',
          country: values.country || '',
          postalCode: values.postalCode || '',
        },
        contact: {
          phone: values.phone || '',
          email: values.email || '',
          managerName: values.managerName || '',
        },
        status: values.status,
      };

      if (editingBranch) {
        await branchService.updateBranch(tenantSlug, editingBranch._id, payload);
        toast.success('Branch updated.');
      } else {
        await branchService.createBranch(tenantSlug, payload);
        toast.success('Branch created.');
      }
      setModalOpen(false);
      loadBranches();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save branch.'));
    }
  };

  const confirmDelete = async () => {
    try {
      await branchService.deleteBranch(tenantSlug, deleteDialog.id);
      toast.success('Branch removed/deactivated.');
      setDeleteDialog({ open: false, id: null });
      loadBranches();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete branch.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Branch Locations</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Manage rental outlets, pickup desks, and depot assignments
          </p>
        </div>
        {isAdminOrOwner && (
          <button type="button" onClick={openCreate} className="btn btn-tenant">
            <Plus size={16} /> Add Branch
          </button>
        )}
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading branches..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Branch Name</th>
                  <th>Code</th>
                  <th>Location</th>
                  <th>Contact</th>
                  <th>Status</th>
                  {isAdminOrOwner && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {branches.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No branches found.
                    </td>
                  </tr>
                ) : (
                  branches.map((b) => (
                    <tr key={b._id}>
                      <td>
                        <strong>{b.name}</strong>
                      </td>
                      <td><code>{b.code || '—'}</code></td>
                      <td>
                        {[b.address?.street, b.address?.city, b.address?.country].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td>
                        <div>{b.contact?.phone}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.contact?.email}</div>
                      </td>
                      <td>
                        <Badge status={b.status} />
                      </td>
                      {isAdminOrOwner && (
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button type="button" onClick={() => openEdit(b)} className="btn btn-sm btn-secondary">
                              <Edit size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteDialog({ open: true, id: b._id })}
                              className="btn btn-sm btn-ghost"
                              style={{ color: 'var(--danger)' }}
                            >
                              <Trash2 size={13} />
                            </button>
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

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingBranch ? 'Edit Branch' : 'Add Branch'} size="lg">
        <form onSubmit={handleSubmit(onSave)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Branch Name *</label>
              <input className="form-input" {...register('name', { required: true })} placeholder="Downtown Hub" />
            </div>
            <div className="form-group">
              <label className="form-label">Branch Code</label>
              <input className="form-input" {...register('code')} placeholder="DT-01" />
            </div>
            <div className="form-group">
              <label className="form-label">City</label>
              <input className="form-input" {...register('city')} />
            </div>
            <div className="form-group">
              <label className="form-label">Country</label>
              <input className="form-input" {...register('country')} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" {...register('phone')} />
            </div>
            <div className="form-group">
              <label className="form-label">Manager Name</label>
              <input className="form-input" {...register('managerName')} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Street Address</label>
            <input className="form-input" {...register('street')} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-tenant" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Branch'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, id: null })}
        onConfirm={confirmDelete}
        title="Delete Branch"
        message="Are you sure you want to delete/deactivate this branch location?"
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </div>
  );
};

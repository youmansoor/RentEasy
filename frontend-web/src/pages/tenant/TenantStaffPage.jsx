import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { UserCog, Plus, Edit } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { tenantService } from '../../services/tenantService';
import { formatDate, extractApiError } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantStaffPage = () => {
  const { tenantSlug } = useParams();
  const toast = useToast();

  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);

  const loadStaff = () => {
    setLoading(true);
    tenantService
      .listStaff(tenantSlug)
      .then((res) => setStaffList(res.data.staff || []))
      .catch((err) => setError(extractApiError(err, 'Failed to load staff list.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStaff();
  }, [tenantSlug]);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const openCreate = () => {
    setEditingStaff(null);
    reset({
      fullName: '',
      email: '',
      password: '',
      phone: '',
      role: 'staff',
    });
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditingStaff(s);
    reset({
      role: s.role,
      status: s.status,
    });
    setModalOpen(true);
  };

  const onSave = async (values) => {
    try {
      if (editingStaff) {
        await tenantService.updateStaff(tenantSlug, editingStaff._id, {
          role: values.role,
          status: values.status,
        });
        toast.success('Staff membership updated.');
      } else {
        await tenantService.addStaff(tenantSlug, {
          fullName: values.fullName,
          email: values.email,
          password: values.password || undefined,
          phone: values.phone || '',
          role: values.role,
        });
        toast.success('Staff added to business.');
      }
      setModalOpen(false);
      loadStaff();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save staff member.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Staff & Permissions</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Manage administrative operators, dispatchers, and business team members
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn btn-tenant">
          <Plus size={16} /> Add Staff Member
        </button>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading staff roster..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <strong>{s.userId?.fullName || 'User'}</strong>
                    </td>
                    <td>{s.userId?.email}</td>
                    <td>
                      <Badge variant={s.role === 'owner' ? 'info' : s.role === 'admin' ? 'warning' : 'neutral'}>
                        {s.role}
                      </Badge>
                    </td>
                    <td>
                      <Badge status={s.status} />
                    </td>
                    <td>{formatDate(s.joinedAt || s.createdAt)}</td>
                    <td>
                      {s.role !== 'owner' && (
                        <button type="button" onClick={() => openEdit(s)} className="btn btn-sm btn-secondary">
                          <Edit size={13} /> Edit
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}>
        <form onSubmit={handleSubmit(onSave)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {!editingStaff && (
            <>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" {...register('fullName', { required: true })} placeholder="Sarah Connor" />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input type="email" className="form-input" {...register('email', { required: true })} placeholder="sarah@agency.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Initial Password (optional)</label>
                <input type="password" className="form-input" {...register('password')} placeholder="Minimum 8 characters" />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" {...register('phone')} />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-select" {...register('role')}>
              <option value="staff">Staff (Fleet & Bookings)</option>
              <option value="admin">Admin (Full Business Control)</option>
            </select>
          </div>

          {editingStaff && (
            <div className="form-group">
              <label className="form-label">Membership Status</label>
              <select className="form-select" {...register('status')}>
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-tenant" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Staff'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

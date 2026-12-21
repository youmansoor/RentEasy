import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Layers, Plus, Edit } from 'lucide-react';
import { platformService } from '../../services/platformService';
import { formatCurrency, extractApiError } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const PlatformPlansPage = () => {
  const toast = useToast();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);

  const loadPlans = () => {
    setLoading(true);
    platformService
      .listPlans()
      .then((res) => setPlans(res.data.plans || []))
      .catch((err) => setError(extractApiError(err, 'Failed to load plans.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const openCreate = () => {
    setEditingPlan(null);
    reset({
      name: '',
      code: '',
      description: '',
      monthlyPrice: 49,
      annualPrice: 490,
      currency: 'USD',
      maxVehicles: 20,
      maxStaff: 5,
      maxBranches: 2,
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingPlan(p);
    reset({
      name: p.name,
      code: p.code,
      description: p.description || '',
      monthlyPrice: p.monthlyPrice,
      annualPrice: p.annualPrice,
      currency: p.currency,
      maxVehicles: p.limits?.maxVehicles || 10,
      maxStaff: p.limits?.maxStaff || 3,
      maxBranches: p.limits?.maxBranches || 1,
      isActive: p.isActive,
    });
    setModalOpen(true);
  };

  const onSave = async (values) => {
    try {
      const payload = {
        name: values.name,
        code: values.code,
        description: values.description || '',
        monthlyPrice: Number(values.monthlyPrice),
        annualPrice: Number(values.annualPrice),
        currency: values.currency,
        limits: {
          maxVehicles: Number(values.maxVehicles),
          maxStaff: Number(values.maxStaff),
          maxBranches: Number(values.maxBranches),
          features: [],
        },
        isActive: values.isActive,
      };

      if (editingPlan) {
        await platformService.updatePlan(editingPlan._id, payload);
        toast.success('Plan updated.');
      } else {
        await platformService.createPlan(payload);
        toast.success('Plan created.');
      }
      setModalOpen(false);
      loadPlans();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save plan.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>SaaS Subscription Plans</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Configure tiers, vehicle and branch limits, and pricing models
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn btn-platform">
          <Plus size={16} /> New Plan
        </button>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading SaaS plans..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Plan Name</th>
                  <th>Code</th>
                  <th>Monthly Rate</th>
                  <th>Annual Rate</th>
                  <th>Limits</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <strong>{p.name}</strong>
                    </td>
                    <td><code>{p.code}</code></td>
                    <td>{formatCurrency(p.monthlyPrice, p.currency)}</td>
                    <td>{formatCurrency(p.annualPrice, p.currency)}</td>
                    <td>
                      {p.limits?.maxVehicles} veh • {p.limits?.maxBranches} br • {p.limits?.maxStaff} staff
                    </td>
                    <td>
                      <Badge variant={p.isActive ? 'success' : 'neutral'}>
                        {p.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td>
                      <button type="button" onClick={() => openEdit(p)} className="btn btn-sm btn-secondary">
                        <Edit size={13} /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingPlan ? 'Edit Plan' : 'Create SaaS Plan'} size="lg">
        <form onSubmit={handleSubmit(onSave)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Plan Name *</label>
              <input className="form-input" {...register('name', { required: true })} placeholder="Scale" />
            </div>
            <div className="form-group">
              <label className="form-label">Code *</label>
              <input className="form-input" {...register('code', { required: true })} placeholder="scale" />
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Price *</label>
              <input type="number" step="0.01" className="form-input" {...register('monthlyPrice', { required: true })} />
            </div>
            <div className="form-group">
              <label className="form-label">Annual Price *</label>
              <input type="number" step="0.01" className="form-input" {...register('annualPrice', { required: true })} />
            </div>
            <div className="form-group">
              <label className="form-label">Max Vehicles *</label>
              <input type="number" min={1} className="form-input" {...register('maxVehicles', { required: true })} />
            </div>
            <div className="form-group">
              <label className="form-label">Max Branches *</label>
              <input type="number" min={1} className="form-input" {...register('maxBranches', { required: true })} />
            </div>
            <div className="form-group">
              <label className="form-label">Max Staff *</label>
              <input type="number" min={1} className="form-input" {...register('maxStaff', { required: true })} />
            </div>
            <div className="form-group" style={{ justifyContent: 'center' }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginTop: 16 }}>
                <input type="checkbox" {...register('isActive')} />
                Plan is Active for onboarding
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-platform" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Plan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

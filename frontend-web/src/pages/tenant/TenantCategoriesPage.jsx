import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Tags, Plus, Edit, Trash2 } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { vehicleService } from '../../services/vehicleService';
import { extractApiError } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantCategoriesPage = () => {
  const { tenantSlug } = useParams();
  const { userRole } = useTenant();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null });

  const isAdminOrOwner = ['owner', 'admin'].includes(userRole);

  const loadCategories = () => {
    setLoading(true);
    vehicleService
      .listCategories(tenantSlug, { includeInactive: 'true' })
      .then((res) => setCategories(res.data.categories || []))
      .catch((err) => setError(extractApiError(err, 'Failed to load categories.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, [tenantSlug]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm();

  const openCreate = () => {
    setEditingCategory(null);
    reset({ name: '', description: '', isActive: true });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingCategory(cat);
    reset({ name: cat.name, description: cat.description || '', isActive: cat.isActive });
    setModalOpen(true);
  };

  const onSave = async (values) => {
    try {
      if (editingCategory) {
        await vehicleService.updateCategory(tenantSlug, editingCategory._id, values);
        toast.success('Category updated.');
      } else {
        await vehicleService.createCategory(tenantSlug, values);
        toast.success('Category created.');
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save category.'));
    }
  };

  const confirmDelete = async () => {
    try {
      await vehicleService.deleteCategory(tenantSlug, deleteDialog.id);
      toast.success('Category deleted/deactivated.');
      setDeleteDialog({ open: false, id: null });
      loadCategories();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete category.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Vehicle Categories</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Organize your rental fleet by vehicle segments (e.g. SUV, Luxury, Economy)
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn btn-tenant">
          <Plus size={16} /> Add Category
        </button>
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <Spinner label="Loading categories..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category Name</th>
                  <th>Slug</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No categories yet. Click &quot;Add Category&quot; to organize your fleet.
                    </td>
                  </tr>
                ) : (
                  categories.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <strong>{c.name}</strong>
                      </td>
                      <td>
                        <code>{c.slug}</code>
                      </td>
                      <td>{c.description || '—'}</td>
                      <td>
                        <Badge variant={c.isActive ? 'success' : 'neutral'}>
                          {c.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" onClick={() => openEdit(c)} className="btn btn-sm btn-secondary">
                            <Edit size={13} /> Edit
                          </button>
                          {isAdminOrOwner && (
                            <button
                              type="button"
                              onClick={() => setDeleteDialog({ open: true, id: c._id })}
                              className="btn btn-sm btn-ghost"
                              style={{ color: 'var(--danger)' }}
                            >
                              <Trash2 size={13} />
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
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingCategory ? 'Edit Category' : 'Create Category'}>
        <form onSubmit={handleSubmit(onSave)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Category Name *</label>
            <input className="form-input" {...register('name', { required: true })} placeholder="SUV, Compact, Sports..." />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea rows={3} className="form-textarea" {...register('description')} placeholder="Brief summary for customers..." />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" {...register('isActive')} />
              Category is Active
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-tenant" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, id: null })}
        onConfirm={confirmDelete}
        title="Delete Category"
        message="Are you sure you want to delete or deactivate this category?"
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </div>
  );
};

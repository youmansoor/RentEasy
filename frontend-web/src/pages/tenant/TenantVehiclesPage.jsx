import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Car,
  Plus,
  Edit,
  Trash2,
  Upload,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { vehicleService } from '../../services/vehicleService';
import { branchService } from '../../services/branchService';
import { vehicleSchema } from '../../validators/schemas';
import { formatCurrency, resolveAssetUrl, extractApiError } from '../../utils/formatters';
import { FUEL_TYPES, TRANSMISSIONS } from '../../constants/enums';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Pagination } from '../../components/common/Pagination';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantVehiclesPage = () => {
  const { tenantSlug } = useParams();
  const { settings, userRole } = useTenant();
  const toast = useToast();

  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [branches, setBranches] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [activeVehicleForImages, setActiveVehicleForImages] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, vehicleId: null });
  const [uploading, setUploading] = useState(false);

  const isAdminOrOwner = ['owner', 'admin'].includes(userRole);

  const loadData = () => {
    setLoading(true);
    setError('');
    const params = { page, limit: 10, includeInactive: 'true' };
    if (search) params.search = search;

    Promise.all([
      vehicleService.listVehicles(tenantSlug, params),
      vehicleService.listCategories(tenantSlug),
      branchService.listBranches(tenantSlug),
    ])
      .then(([vehRes, catRes, brRes]) => {
        setVehicles(vehRes.data.vehicles || []);
        setMeta(vehRes.meta);
        setCategories(catRes.data.categories || []);
        setBranches(brRes.data.branches || []);
      })
      .catch((err) => {
        setError(extractApiError(err, 'Failed to load fleet.'));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [tenantSlug, page]);

  // Form setup
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(vehicleSchema),
  });

  const openCreateModal = () => {
    setEditingVehicle(null);
    reset({
      name: '',
      brand: '',
      model: '',
      year: new Date().getFullYear(),
      registrationNumber: '',
      categoryId: categories[0]?._id || '',
      branchId: '',
      description: '',
      dailyPrice: 50,
      fuelType: 'Petrol',
      transmission: 'Automatic',
      seatingCapacity: 5,
      isAvailable: true,
    });
    setFormModalOpen(true);
  };

  const openEditModal = (veh) => {
    setEditingVehicle(veh);
    reset({
      name: veh.name,
      brand: veh.brand,
      model: veh.model,
      year: veh.year || '',
      registrationNumber: veh.registrationNumber,
      categoryId: veh.categoryId?._id || veh.categoryId,
      branchId: veh.branchId?._id || veh.branchId || '',
      description: veh.description || '',
      dailyPrice: veh.dailyPrice,
      fuelType: veh.fuelType,
      transmission: veh.transmission,
      seatingCapacity: veh.seatingCapacity,
      isAvailable: veh.isAvailable,
    });
    setFormModalOpen(true);
  };

  const onSaveVehicle = async (values) => {
    try {
      const payload = {
        ...values,
        year: values.year ? Number(values.year) : undefined,
        branchId: values.branchId || null,
      };

      if (editingVehicle) {
        await vehicleService.updateVehicle(tenantSlug, editingVehicle._id, payload);
        toast.success('Vehicle updated successfully.');
      } else {
        await vehicleService.createVehicle(tenantSlug, payload);
        toast.success('Vehicle created successfully.');
      }
      setFormModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save vehicle.'));
    }
  };

  const toggleAvailability = async (veh) => {
    try {
      await vehicleService.toggleAvailability(tenantSlug, veh._id, !veh.isAvailable);
      toast.success(`Vehicle marked ${!veh.isAvailable ? 'Available' : 'Unavailable'}`);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to toggle availability.'));
    }
  };

  const confirmDeactivate = async () => {
    try {
      await vehicleService.deactivateVehicle(tenantSlug, deleteDialog.vehicleId);
      toast.success('Vehicle deactivated successfully.');
      setDeleteDialog({ open: false, vehicleId: null });
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to deactivate vehicle.'));
    }
  };

  const handleUploadImages = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      await vehicleService.uploadImages(tenantSlug, activeVehicleForImages._id, files);
      toast.success('Images uploaded successfully.');
      const updated = await vehicleService.getVehicle(tenantSlug, activeVehicleForImages._id);
      setActiveVehicleForImages(updated.data.vehicle);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to upload images.'));
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteImage = async (imageId) => {
    try {
      await vehicleService.deleteImage(tenantSlug, activeVehicleForImages._id, imageId);
      toast.success('Image removed.');
      const updated = await vehicleService.getVehicle(tenantSlug, activeVehicleForImages._id);
      setActiveVehicleForImages(updated.data.vehicle);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete image.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Fleet Management</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Manage vehicles, rates, branches, images and availability
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn btn-tenant">
          <Plus size={16} /> Add Vehicle
        </button>
      </div>

      <ErrorBanner message={error} />

      {/* Filter Toolbar */}
      <div className="card card-padded" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            className="form-input"
            placeholder="Search by name, brand, model or plate..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadData()}
          />
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>
          Filter
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <Spinner label="Loading fleet..." />
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Reg Number</th>
                  <th>Category</th>
                  <th>Branch</th>
                  <th>Daily Rate</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                      No vehicles found. Click &quot;Add Vehicle&quot; to register your first fleet asset.
                    </td>
                  </tr>
                ) : (
                  vehicles.map((v) => (
                    <tr key={v._id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 6,
                              background: 'var(--bg-subtle)',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {v.images?.[0] ? (
                              <img src={resolveAssetUrl(v.images[0].url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <Car size={18} color="var(--text-muted)" />
                            )}
                          </div>
                          <div>
                            <strong>{v.name}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {v.brand} {v.model} • {v.fuelType}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <code>{v.registrationNumber}</code>
                      </td>
                      <td>{v.categoryId?.name || '—'}</td>
                      <td>{v.branchId?.name || 'Main'}</td>
                      <td>
                        <strong>{formatCurrency(v.dailyPrice, settings?.currency)}</strong>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <Badge variant={v.isActive ? 'success' : 'neutral'}>
                            {v.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => toggleAvailability(v)}
                            className="btn-ghost"
                            style={{
                              padding: 0,
                              fontSize: '0.72rem',
                              color: v.isAvailable ? 'var(--success)' : 'var(--danger)',
                              textAlign: 'left',
                              cursor: 'pointer',
                              border: 'none',
                              background: 'transparent',
                            }}
                          >
                            {v.isAvailable ? '● Available' : '○ Unavailable'}
                          </button>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveVehicleForImages(v);
                              setImageModalOpen(true);
                            }}
                            className="btn btn-sm btn-secondary"
                            title="Manage Images"
                          >
                            <Upload size={13} /> Images ({v.images?.length || 0})
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(v)}
                            className="btn btn-sm btn-secondary"
                            title="Edit Vehicle"
                          >
                            <Edit size={13} />
                          </button>
                          {isAdminOrOwner && v.isActive && (
                            <button
                              type="button"
                              onClick={() => setDeleteDialog({ open: true, vehicleId: v._id })}
                              className="btn btn-sm btn-ghost"
                              style={{ color: 'var(--danger)' }}
                              title="Deactivate Vehicle"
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
          <div style={{ padding: '0 16px 16px' }}>
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSaveVehicle)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Vehicle Name *</label>
              <input className="form-input" {...register('name')} placeholder="Tesla Model 3 Long Range" />
              {errors.name && <span className="form-error">{errors.name.message}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Registration Number (License Plate) *</label>
              <input className="form-input" {...register('registrationNumber')} placeholder="ABC-1234" />
              {errors.registrationNumber && <span className="form-error">{errors.registrationNumber.message}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Brand *</label>
              <input className="form-input" {...register('brand')} placeholder="Tesla" />
              {errors.brand && <span className="form-error">{errors.brand.message}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Model *</label>
              <input className="form-input" {...register('model')} placeholder="Model 3" />
              {errors.model && <span className="form-error">{errors.model.message}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Year</label>
              <input type="number" className="form-input" {...register('year')} placeholder="2024" />
            </div>
            <div className="form-group">
              <label className="form-label">Daily Rental Rate ({settings?.currency || 'USD'}) *</label>
              <input type="number" step="0.01" className="form-input" {...register('dailyPrice')} placeholder="85.00" />
              {errors.dailyPrice && <span className="form-error">{errors.dailyPrice.message}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-select" {...register('categoryId')}>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
              {errors.categoryId && <span className="form-error">{errors.categoryId.message}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Assigned Branch (optional)</label>
              <select className="form-select" {...register('branchId')}>
                <option value="">No specific branch</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Fuel Type *</label>
              <select className="form-select" {...register('fuelType')}>
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Transmission *</label>
              <select className="form-select" {...register('transmission')}>
                {TRANSMISSIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Seating Capacity *</label>
              <input type="number" className="form-input" {...register('seatingCapacity')} />
              {errors.seatingCapacity && <span className="form-error">{errors.seatingCapacity.message}</span>}
            </div>
            <div className="form-group" style={{ justifyContent: 'center' }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginTop: 16 }}>
                <input type="checkbox" {...register('isAvailable')} />
                Vehicle is available for rental immediately
              </label>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description / Features</label>
            <textarea rows={3} className="form-textarea" {...register('description')} placeholder="Bluetooth, heated seats, GPS..." />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setFormModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-tenant" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : editingVehicle ? 'Update Vehicle' : 'Create Vehicle'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Image Upload Modal */}
      <Modal
        isOpen={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        title={`Manage Images: ${activeVehicleForImages?.name}`}
        size="lg"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <label className="btn btn-tenant btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload Images'}
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadImages}
                style={{ display: 'none' }}
                disabled={uploading}
              />
            </label>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Up to 10 images (JPEG, PNG, WebP)
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 12 }}>
            {activeVehicleForImages?.images?.map((img) => (
              <div key={img._id} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', height: 100, border: '1px solid var(--border-color)' }}>
                <img src={resolveAssetUrl(img.url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button
                  type="button"
                  onClick={() => handleDeleteImage(img._id)}
                  style={{
                    position: 'absolute',
                    top: 4,
                    right: 4,
                    background: 'rgba(220, 38, 38, 0.9)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    padding: 4,
                    cursor: 'pointer',
                  }}
                  title="Remove image"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setImageModalOpen(false)}>
              Done
            </button>
          </div>
        </div>
      </Modal>

      {/* Confirm Deactivate Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, vehicleId: null })}
        onConfirm={confirmDeactivate}
        title="Deactivate Vehicle"
        message="Are you sure you want to deactivate this vehicle? It will no longer appear in the customer storefront."
        confirmLabel="Deactivate"
        confirmVariant="danger"
      />
    </div>
  );
};

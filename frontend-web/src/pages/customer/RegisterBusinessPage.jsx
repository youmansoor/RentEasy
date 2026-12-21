import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { registerTenantSchema } from '../../validators/schemas';
import { tenantService } from '../../services/tenantService';
import { extractApiError } from '../../utils/formatters';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const RegisterBusinessPage = () => {
  const [apiError, setApiError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerTenantSchema),
  });

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const payload = {
        businessName: values.businessName,
        businessEmail: values.businessEmail,
        phone: values.phone || '',
        address: values.address || '',
        city: values.city || '',
        country: values.country || '',
        description: values.description || '',
        owner: {
          fullName: values.ownerFullName,
          email: values.ownerEmail,
          password: values.ownerPassword,
          phone: values.ownerPhone || '',
        },
      };
      if (values.slug) payload.slug = values.slug;

      const res = await tenantService.registerTenant(payload);
      setCreatedResult(res.data);
    } catch (err) {
      setApiError(extractApiError(err, 'Unable to register business.'));
    }
  };

  if (createdResult) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div className="card card-padded" style={{ maxWidth: 520, width: '100%', textAlign: 'center' }}>
          <CheckCircle2 size={46} color="#16a34a" style={{ margin: '0 auto 12px' }} />
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 8 }}>Business Registration Submitted</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem', marginBottom: 18 }}>
            <strong>{createdResult.tenant?.name}</strong> has been registered with slug{' '}
            <code>{createdResult.tenant?.slug}</code> and is currently <strong>Pending</strong> Platform Super Admin
            approval.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/" className="btn btn-primary">
              Return Home
            </Link>
            <Link to="/login" className="btn btn-secondary">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', padding: '36px 20px', backgroundColor: 'var(--bg-page)' }}>
      <div className="container" style={{ maxWidth: 740 }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 16 }}>
          <ArrowLeft size={14} /> Back to RentEasy
        </Link>

        <div className="card card-padded">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                background: 'var(--tenant-soft)',
                color: 'var(--tenant-accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Building2 size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Register Your Vehicle Rental Business</h1>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Create your independent RentEasy tenant workspace
              </p>
            </div>
          </div>

          <ErrorBanner message={apiError} />

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, borderBottom: '1px solid var(--border-color)', paddingBottom: 6 }}>
              Business Information
            </h3>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Business Name *</label>
                <input className="form-input" {...register('businessName')} placeholder="ABC Rent A Car" />
                {errors.businessName && <span className="form-error">{errors.businessName.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Preferred URL Slug (optional)</label>
                <input className="form-input" {...register('slug')} placeholder="abc-rent-a-car" />
                {errors.slug && <span className="form-error">{errors.slug.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Business Email *</label>
                <input type="email" className="form-input" {...register('businessEmail')} placeholder="contact@abcrentals.com" />
                {errors.businessEmail && <span className="form-error">{errors.businessEmail.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Business Phone</label>
                <input className="form-input" {...register('phone')} placeholder="+1 555 0200" />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" {...register('city')} placeholder="Austin" />
              </div>
              <div className="form-group">
                <label className="form-label">Country</label>
                <input className="form-input" {...register('country')} placeholder="USA" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Street Address</label>
              <input className="form-input" {...register('address')} placeholder="123 Main Blvd" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea rows={3} className="form-textarea" {...register('description')} placeholder="Tell customers about your fleet and services..." />
            </div>

            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, borderBottom: '1px solid var(--border-color)', paddingBottom: 6, marginTop: 6 }}>
              Owner Account
            </h3>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Owner Full Name *</label>
                <input className="form-input" {...register('ownerFullName')} placeholder="Alex Morgan" />
                {errors.ownerFullName && <span className="form-error">{errors.ownerFullName.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Owner Email *</label>
                <input type="email" className="form-input" {...register('ownerEmail')} placeholder="alex@abcrentals.com" />
                {errors.ownerEmail && <span className="form-error">{errors.ownerEmail.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Owner Password *</label>
                <input type="password" className="form-input" {...register('ownerPassword')} placeholder="Minimum 8 characters" />
                {errors.ownerPassword && <span className="form-error">{errors.ownerPassword.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Owner Phone</label>
                <input className="form-input" {...register('ownerPhone')} placeholder="+1 555 0201" />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Link to="/" className="btn btn-secondary">Cancel</Link>
              <button type="submit" className="btn btn-tenant" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit Business Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

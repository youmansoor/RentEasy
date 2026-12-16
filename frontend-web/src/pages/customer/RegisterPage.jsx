import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Car, ArrowLeft } from 'lucide-react';
import { registerCustomerSchema } from '../../validators/schemas';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const RegisterPage = () => {
  const [searchParams] = useSearchParams();
  const initialTenant = searchParams.get('tenant') || '';
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerCustomerSchema),
    defaultValues: {
      tenantSlug: initialTenant,
    },
  });

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const payload = {
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        phone: values.phone || '',
      };
      if (values.tenantSlug) {
        payload.tenantSlug = values.tenantSlug;
      }
      await registerUser(payload);
      toast.success('Account created successfully!');
      if (values.tenantSlug) {
        navigate(`/t/${values.tenantSlug}`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setApiError(extractApiError(err, 'Registration failed.'));
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card card-padded" style={{ width: '100%', maxWidth: 460 }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 18 }}>
          <ArrowLeft size={14} /> Back to RentEasy
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 9,
              background: 'var(--primary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Car size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Create Customer Account</h1>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Book vehicles across any RentEasy business</p>
          </div>
        </div>

        <ErrorBanner message={apiError} />

        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name</label>
            <input id="reg-name" className="form-input" {...register('fullName')} placeholder="Jane Doe" />
            {errors.fullName && <span className="form-error">{errors.fullName.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" className="form-input" {...register('email')} placeholder="jane@example.com" />
            {errors.email && <span className="form-error">{errors.email.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-phone">Phone (optional)</label>
            <input id="reg-phone" className="form-input" {...register('phone')} placeholder="+1 555 0100" />
            {errors.phone && <span className="form-error">{errors.phone.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">Password</label>
            <input id="reg-password" type="password" className="form-input" {...register('password')} placeholder="Minimum 8 characters" />
            {errors.password && <span className="form-error">{errors.password.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-tenant">Rental Business Slug (optional)</label>
            <input id="reg-tenant" className="form-input" {...register('tenantSlug')} placeholder="abc-rent-a-car" />
            {errors.tenantSlug && <span className="form-error">{errors.tenantSlug.message}</span>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ marginTop: 16, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};

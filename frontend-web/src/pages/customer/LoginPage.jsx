import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Car, ArrowLeft } from 'lucide-react';
import { loginSchema } from '../../validators/schemas';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const LoginPage = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const data = await login(values);
      toast.success(`Welcome back, ${data.user.fullName}`);

      const from = location.state?.from;
      if (from) {
        navigate(from, { replace: true });
        return;
      }

      const firstAdmin = (data.memberships || []).find(
        (m) => ['owner', 'admin', 'staff'].includes(m.role) && m.tenantId?.status === 'Active'
      );
      if (firstAdmin) {
        navigate(`/admin/${firstAdmin.tenantId.slug}`, { replace: true });
        return;
      }

      const firstCustomer = (data.memberships || []).find((m) => m.tenantId?.status === 'Active');
      if (firstCustomer) {
        navigate(`/t/${firstCustomer.tenantId.slug}`, { replace: true });
        return;
      }

      navigate('/', { replace: true });
    } catch (err) {
      setApiError(extractApiError(err, 'Invalid email or password.'));
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card card-padded" style={{ width: '100%', maxWidth: 420 }}>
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
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Sign In to RentEasy</h1>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Customer & Business Staff Portal</p>
          </div>
        </div>

        <ErrorBanner message={apiError} />

        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email</label>
            <input id="login-email" type="email" className="form-input" {...register('email')} placeholder="you@example.com" />
            {errors.email && <span className="form-error">{errors.email.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input id="login-password" type="password" className="form-input" {...register('password')} placeholder="••••••••" />
            {errors.password && <span className="form-error">{errors.password.message}</span>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ marginTop: 4 }}>
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border-color)', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>
            New customer? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>Create an account</Link>
          </span>
          <span>
            Platform administrator? <Link to="/platform/login" style={{ color: 'var(--platform-accent)', fontWeight: 600 }}>Platform Super Admin Login</Link>
          </span>
        </div>
      </div>
    </div>
  );
};

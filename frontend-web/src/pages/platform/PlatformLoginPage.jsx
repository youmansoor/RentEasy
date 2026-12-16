import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { loginSchema } from '../../validators/schemas';
import { usePlatformAuth } from '../../context/PlatformAuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const PlatformLoginPage = () => {
  const { platformLogin } = usePlatformAuth();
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
      const data = await platformLogin(values);
      toast.success(`Platform session opened for ${data.platformUser.fullName}`);
      const from = location.state?.from || '/platform';
      navigate(from, { replace: true });
    } catch (err) {
      setApiError(extractApiError(err, 'Platform credentials invalid or insufficient privileges.'));
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#090d16',
        padding: 20,
      }}
    >
      <div
        className="card card-padded"
        style={{
          width: '100%',
          maxWidth: 420,
          backgroundColor: '#0f172a',
          borderColor: '#1e293b',
          color: '#f8fafc',
        }}
      >
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.82rem',
            color: '#94a3b8',
            marginBottom: 20,
          }}
        >
          <ArrowLeft size={14} /> Back to RentEasy Home
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'var(--platform-accent)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShieldCheck size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fff' }}>Platform Super Admin</h1>
            <p style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Restricted platform operator authentication</p>
          </div>
        </div>

        <ErrorBanner message={apiError} />

        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" style={{ color: '#cbd5e1' }} htmlFor="platform-email">
              Platform Admin Email
            </label>
            <input
              id="platform-email"
              type="email"
              className="form-input"
              style={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
              {...register('email')}
              placeholder="admin@renteasy.local"
            />
            {errors.email && <span className="form-error">{errors.email.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" style={{ color: '#cbd5e1' }} htmlFor="platform-password">
              Password
            </label>
            <input
              id="platform-password"
              type="password"
              className="form-input"
              style={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
              {...register('password')}
              placeholder="••••••••"
            />
            {errors.password && <span className="form-error">{errors.password.message}</span>}
          </div>

          <button
            type="submit"
            className="btn btn-platform"
            disabled={isSubmitting}
            style={{ marginTop: 6 }}
          >
            {isSubmitting ? 'Authenticating...' : 'Sign In to Platform'}
          </button>
        </form>
      </div>
    </div>
  );
};

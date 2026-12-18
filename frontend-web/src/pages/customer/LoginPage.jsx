import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Car, ArrowLeft, Eye, EyeOff } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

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
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        backgroundColor: 'var(--bg-page)',
      }}
    >
      {/* Left decorative panel */}
      <div
        style={{
          flex: 1,
          background:
            'radial-gradient(ellipse at 60% 30%, rgba(83,109,254,0.3), transparent 55%), linear-gradient(145deg, #0d1117 0%, #121923 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 48,
        }}
        className="desktop-nav"
      >
        <div style={{ maxWidth: 400, textAlign: 'center' }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              background: 'var(--brand-volt)',
              color: 'var(--brand-dark)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px',
            }}
          >
            <Car size={34} strokeWidth={2} />
          </div>
          <h2
            style={{
              color: '#fff',
              fontSize: '1.9rem',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              marginBottom: 12,
            }}
          >
            RentEasy
          </h2>
          <p style={{ color: '#64748b', fontSize: '1rem', lineHeight: 1.6 }}>
            One account for every rental business. Find, book, and manage your trips — all from a single platform.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div
        style={{
          width: '100%',
          maxWidth: 480,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '40px 40px',
          backgroundColor: 'var(--bg-surface)',
          borderLeft: '1px solid var(--border-color)',
        }}
      >
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.82rem',
            color: 'var(--text-muted)',
            marginBottom: 36,
            fontWeight: 500,
          }}
        >
          <ArrowLeft size={14} /> Back to RentEasy
        </Link>

        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Welcome back</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 6 }}>
            Sign in to your customer or staff account.
          </p>
        </div>

        <ErrorBanner message={apiError} />

        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              {...register('email')}
              placeholder="you@example.com"
            />
            {errors.email && <span className="form-error">{errors.email.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                {...register('password')}
                placeholder="••••••••"
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  padding: 0,
                  display: 'flex',
                }}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <span className="form-error">{errors.password.message}</span>}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={isSubmitting}
            style={{ marginTop: 4 }}
          >
            {isSubmitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div
          style={{
            marginTop: 24,
            paddingTop: 20,
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            New to RentEasy?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Create a free account
            </Link>
          </span>
          <span>
            Platform admin?{' '}
            <Link to="/platform/login" style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
              Platform login →
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
};

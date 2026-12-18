import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck, ArrowLeft, Eye, EyeOff } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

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
        background:
          'radial-gradient(ellipse at 60% 20%, rgba(83,109,254,0.2), transparent 55%), linear-gradient(145deg, #060b12 0%, #0d1117 100%)',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          display: 'flex',
          flexDirection: 'column',
          gap: 0,
        }}
      >
        {/* Card */}
        <div
          style={{
            backgroundColor: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: 'var(--radius-xl)',
            padding: '36px 32px',
            boxShadow: '0 32px 80px rgba(0,0,0,0.5)',
          }}
        >
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.82rem',
              color: '#475569',
              marginBottom: 28,
              fontWeight: 500,
            }}
          >
            <ArrowLeft size={13} /> Back to RentEasy
          </Link>

          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 13,
                background: 'linear-gradient(135deg, var(--brand-volt) 0%, #a3e635 100%)',
                color: 'var(--brand-dark)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={22} strokeWidth={2} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>
                Platform Control
              </h1>
              <p style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 500 }}>
                Restricted operator access
              </p>
            </div>
          </div>

          <ErrorBanner message={apiError} />

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label
                className="form-label"
                style={{ color: '#94a3b8' }}
                htmlFor="platform-email"
              >
                Admin Email
              </label>
              <input
                id="platform-email"
                type="email"
                className="form-input"
                style={{
                  backgroundColor: '#1e293b',
                  borderColor: '#334155',
                  color: '#f1f5f9',
                }}
                {...register('email')}
                placeholder="admin@renteasy.local"
              />
              {errors.email && <span className="form-error">{errors.email.message}</span>}
            </div>

            <div className="form-group">
              <label
                className="form-label"
                style={{ color: '#94a3b8' }}
                htmlFor="platform-password"
              >
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="platform-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  style={{
                    backgroundColor: '#1e293b',
                    borderColor: '#334155',
                    color: '#f1f5f9',
                    paddingRight: 42,
                  }}
                  {...register('password')}
                  placeholder="••••••••"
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
                    color: '#475569',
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
              className="btn btn-platform btn-lg"
              disabled={isSubmitting}
              style={{ marginTop: 6 }}
            >
              {isSubmitting ? 'Authenticating…' : 'Sign In to Platform'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', fontSize: '0.78rem', color: '#1e293b', marginTop: 16 }}>
          This portal is restricted to authorized platform operators only.
        </p>
      </div>
    </div>
  );
};

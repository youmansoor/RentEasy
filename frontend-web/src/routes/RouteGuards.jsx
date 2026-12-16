import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePlatformAuth } from '../context/PlatformAuthContext';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';
import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export const RequireUserAuth = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Verifying your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  return children;
};

export const RequireTenantRole = ({ allowedRoles = [], children }) => {
  const { isAuthenticated, loading, getMembershipForSlug } = useAuth();
  const { tenantSlug } = useParams();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Verifying workspace permissions..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  const membership = getMembershipForSlug(tenantSlug);

  if (!membership) {
    return (
      <div className="container" style={{ padding: '60px 20px', maxWidth: 560 }}>
        <EmptyState
          icon={ShieldAlert}
          title="Tenant Access Denied"
          description={`You do not have an active membership for "${tenantSlug}". Please switch to an authorized business workspace or sign in with an authorized account.`}
          action={
            <Link to="/" className="btn btn-primary">
              Return to RentEasy Home
            </Link>
          }
        />
      </div>
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
    return (
      <div className="container" style={{ padding: '60px 20px', maxWidth: 560 }}>
        <EmptyState
          icon={ShieldAlert}
          title="Insufficient Permissions"
          description={`Your role (${membership.role}) does not have permission to access this area.`}
          action={
            <Link to={`/t/${tenantSlug}`} className="btn btn-secondary">
              Go to Storefront
            </Link>
          }
        />
      </div>
    );
  }

  if (membership.tenantId?.status && membership.tenantId.status !== 'Active') {
    return (
      <div className="container" style={{ padding: '60px 20px', maxWidth: 560 }}>
        <EmptyState
          icon={ShieldAlert}
          title={`Business ${membership.tenantId.status}`}
          description={`"${membership.tenantId.name}" is currently ${membership.tenantId.status}. Business operations are restricted until the business is Active.`}
          action={
            <Link to="/" className="btn btn-secondary">
              Return Home
            </Link>
          }
        />
      </div>
    );
  }

  return children;
};

export const RequirePlatformAuth = ({ children }) => {
  const { isPlatformAuthenticated, loading } = usePlatformAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Verifying platform session..." />;
  }

  if (!isPlatformAuthenticated) {
    return <Navigate to="/platform/login" state={{ from: location.pathname }} replace />;
  }

  return children;
};

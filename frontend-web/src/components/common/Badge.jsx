import { STATUS_BADGE_MAP } from '../../constants/enums';

export const Badge = ({ children, variant, status, className = '' }) => {
  const resolvedVariant = variant || STATUS_BADGE_MAP[status || children] || 'neutral';
  return <span className={`badge badge-${resolvedVariant} ${className}`}>{children || status}</span>;
};

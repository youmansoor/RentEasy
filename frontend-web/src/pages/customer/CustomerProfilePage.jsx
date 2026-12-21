import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { User, KeyRound, Building2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';
import { extractApiError } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const CustomerProfilePage = () => {
  const { user, memberships, refreshProfile } = useAuth();
  const toast = useToast();

  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const {
    register: regProfile,
    handleSubmit: handleProfileSubmit,
    formState: { isSubmitting: isProfileSubmitting },
  } = useForm({
    defaultValues: {
      fullName: user?.fullName || '',
      phone: user?.phone || '',
    },
  });

  const {
    register: regPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { isSubmitting: isPasswordSubmitting },
  } = useForm();

  const onUpdateProfile = async (values) => {
    setProfileError('');
    try {
      await authService.updateMe(values);
      await refreshProfile();
      toast.success('Profile updated successfully.');
    } catch (err) {
      setProfileError(extractApiError(err, 'Failed to update profile.'));
    }
  };

  const onChangePassword = async (values) => {
    setPasswordError('');
    try {
      await authService.changePassword(values);
      toast.success('Password changed successfully.');
      resetPassword();
    } catch (err) {
      setPasswordError(extractApiError(err, 'Failed to change password.'));
    }
  };

  return (
    <div className="container" style={{ padding: '32px 20px', maxWidth: 840 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Account & Profile</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Manage your global customer credentials and view authorized rental business memberships
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 24 }}>
        {/* Profile Card */}
        <div className="card card-padded">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
            <User size={18} /> Personal Details
          </h3>
          <ErrorBanner message={profileError} />
          <form onSubmit={handleProfileSubmit(onUpdateProfile)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" {...regProfile('fullName')} />
            </div>
            <div className="form-group">
              <label className="form-label">Email (Read Only)</label>
              <input className="form-input" value={user?.email || ''} disabled style={{ backgroundColor: 'var(--bg-subtle)' }} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" {...regProfile('phone')} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={isProfileSubmitting}>
              {isProfileSubmitting ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>

        {/* Password Card */}
        <div className="card card-padded">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
            <KeyRound size={18} /> Change Password
          </h3>
          <ErrorBanner message={passwordError} />
          <form onSubmit={handlePasswordSubmit(onChangePassword)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input type="password" className="form-input" {...regPassword('currentPassword')} placeholder="••••••••" />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input type="password" className="form-input" {...regPassword('newPassword')} placeholder="Minimum 8 characters" />
            </div>
            <button type="submit" className="btn btn-secondary" disabled={isPasswordSubmitting}>
              {isPasswordSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>

      {/* Tenant Memberships Card */}
      <div className="card card-padded" style={{ marginTop: 24 }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
          <Building2 size={18} /> Authorized Business Memberships
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
          Your global account connects to the following rental agencies:
        </p>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Business Name</th>
                <th>Slug</th>
                <th>Assigned Role</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {memberships.map((m) => (
                <tr key={m._id}>
                  <td>
                    <strong>{m.tenantId?.name || 'Business'}</strong>
                  </td>
                  <td>/{m.tenantId?.slug}</td>
                  <td>
                    <strong style={{ textTransform: 'capitalize' }}>{m.role}</strong>
                  </td>
                  <td>
                    <Badge status={m.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

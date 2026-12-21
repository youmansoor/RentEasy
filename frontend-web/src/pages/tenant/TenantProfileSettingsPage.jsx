import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Settings, Save, Building2 } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useToast } from '../../context/ToastContext';
import { tenantService } from '../../services/tenantService';
import { extractApiError } from '../../utils/formatters';
import { Spinner } from '../../components/common/Spinner';
import { ErrorBanner } from '../../components/common/ErrorBanner';

export const TenantProfileSettingsPage = () => {
  const { tenantSlug } = useParams();
  const { tenant, settings, reloadTenant } = useTenant();
  const toast = useToast();

  const [profileError, setProfileError] = useState('');
  const [settingsError, setSettingsError] = useState('');

  const {
    register: regProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { isSubmitting: isProfileSubmitting },
  } = useForm({
    defaultValues: {
      name: tenant?.name || '',
      email: tenant?.email || '',
      phone: tenant?.phone || '',
      city: tenant?.city || '',
      country: tenant?.country || '',
      address: tenant?.address || '',
      description: tenant?.description || '',
      logoUrl: tenant?.logoUrl || '',
    },
  });

  const {
    register: regSettings,
    handleSubmit: handleSettingsSubmit,
    reset: resetSettings,
    formState: { isSubmitting: isSettingsSubmitting },
  } = useForm({
    defaultValues: {
      currency: settings?.currency || 'USD',
      timezone: settings?.timezone || 'UTC',
      minRentalDays: settings?.minRentalDays || 1,
      maxRentalDays: settings?.maxRentalDays || 30,
      requireBookingApproval: settings?.requireBookingApproval ?? true,
      allowSameDayBooking: settings?.allowSameDayBooking ?? true,
      bookingTerms: settings?.bookingTerms || '',
    },
  });

  useEffect(() => {
    if (tenant) {
      resetProfile({
        name: tenant.name || '',
        email: tenant.email || '',
        phone: tenant.phone || '',
        city: tenant.city || '',
        country: tenant.country || '',
        address: tenant.address || '',
        description: tenant.description || '',
        logoUrl: tenant.logoUrl || '',
      });
    }
  }, [tenant, resetProfile]);

  useEffect(() => {
    if (settings) {
      resetSettings({
        currency: settings.currency || 'USD',
        timezone: settings.timezone || 'UTC',
        minRentalDays: settings.minRentalDays || 1,
        maxRentalDays: settings.maxRentalDays || 30,
        requireBookingApproval: settings.requireBookingApproval ?? true,
        allowSameDayBooking: settings.allowSameDayBooking ?? true,
        bookingTerms: settings.bookingTerms || '',
      });
    }
  }, [settings, resetSettings]);

  const onSaveProfile = async (values) => {
    setProfileError('');
    try {
      await tenantService.updateTenantProfile(tenantSlug, values);
      await reloadTenant();
      toast.success('Business profile updated.');
    } catch (err) {
      setProfileError(extractApiError(err, 'Failed to update business profile.'));
    }
  };

  const onSaveSettings = async (values) => {
    setSettingsError('');
    try {
      await tenantService.updateTenantSettings(tenantSlug, {
        currency: values.currency,
        timezone: values.timezone,
        minRentalDays: Number(values.minRentalDays),
        maxRentalDays: Number(values.maxRentalDays),
        requireBookingApproval: values.requireBookingApproval,
        allowSameDayBooking: values.allowSameDayBooking,
        bookingTerms: values.bookingTerms || '',
      });
      await reloadTenant();
      toast.success('Booking policies updated.');
    } catch (err) {
      setSettingsError(extractApiError(err, 'Failed to update settings.'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 900 }}>
      <div>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Business Profile & Policies</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Update storefront branding, contact information, and rental validation rules
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 24 }}>
        {/* Profile Card */}
        <div className="card card-padded">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={18} /> Business Profile
          </h3>
          <ErrorBanner message={profileError} />
          <form onSubmit={handleProfileSubmit(onSaveProfile)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Business Name</label>
              <input className="form-input" {...regProfile('name')} />
            </div>
            <div className="form-group">
              <label className="form-label">Public Email</label>
              <input type="email" className="form-input" {...regProfile('email')} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" {...regProfile('phone')} />
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" {...regProfile('city')} />
              </div>
              <div className="form-group">
                <label className="form-label">Country</label>
                <input className="form-input" {...regProfile('country')} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" {...regProfile('address')} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea rows={3} className="form-textarea" {...regProfile('description')} />
            </div>
            <button type="submit" className="btn btn-tenant" disabled={isProfileSubmitting}>
              {isProfileSubmitting ? 'Saving...' : 'Save Business Profile'}
            </button>
          </form>
        </div>

        {/* Settings Card */}
        <div className="card card-padded">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={18} /> Rental Policies & Settings
          </h3>
          <ErrorBanner message={settingsError} />
          <form onSubmit={handleSettingsSubmit(onSaveSettings)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Currency (3 Letters)</label>
                <input className="form-input" {...regSettings('currency')} maxLength={3} />
              </div>
              <div className="form-group">
                <label className="form-label">Timezone</label>
                <input className="form-input" {...regSettings('timezone')} />
              </div>
              <div className="form-group">
                <label className="form-label">Min Rental Days</label>
                <input type="number" min={1} className="form-input" {...regSettings('minRentalDays')} />
              </div>
              <div className="form-group">
                <label className="form-label">Max Rental Days</label>
                <input type="number" min={1} className="form-input" {...regSettings('maxRentalDays')} />
              </div>
            </div>

            <div className="form-group" style={{ gap: 8 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" {...regSettings('requireBookingApproval')} />
                Require staff approval before confirming bookings
              </label>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" {...regSettings('allowSameDayBooking')} />
                Allow customers to book for the current day
              </label>
            </div>

            <div className="form-group">
              <label className="form-label">Rental Terms & Conditions</label>
              <textarea rows={4} className="form-textarea" {...regSettings('bookingTerms')} placeholder="Driver requirements, deposit policy, fuel rules..." />
            </div>

            <button type="submit" className="btn btn-tenant" disabled={isSettingsSubmitting}>
              {isSettingsSubmitting ? 'Saving...' : 'Save Rental Policies'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

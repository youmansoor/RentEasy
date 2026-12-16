import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { PlatformAuthProvider } from './context/PlatformAuthContext';

// Route Guards
import { RequireUserAuth, RequireTenantRole, RequirePlatformAuth } from './routes/RouteGuards';

// Layouts
import { CustomerLayout } from './layouts/CustomerLayout';
import { TenantLayout } from './layouts/TenantLayout';
import { PlatformLayout } from './layouts/PlatformLayout';

// Public & Customer Pages
import { MarketplaceHomePage } from './pages/customer/MarketplaceHomePage';
import { LoginPage } from './pages/customer/LoginPage';
import { RegisterPage } from './pages/customer/RegisterPage';
import { RegisterBusinessPage } from './pages/customer/RegisterBusinessPage';
import { CustomerHomePage } from './pages/customer/CustomerHomePage';
import { VehicleListPage } from './pages/customer/VehicleListPage';
import { VehicleDetailPage } from './pages/customer/VehicleDetailPage';
import { CustomerBookingsPage } from './pages/customer/CustomerBookingsPage';
import { CustomerBookingDetailPage } from './pages/customer/CustomerBookingDetailPage';
import { CustomerPaymentsPage } from './pages/customer/CustomerPaymentsPage';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';

// Tenant Admin Pages
import { TenantDashboardPage } from './pages/tenant/TenantDashboardPage';
import { TenantVehiclesPage } from './pages/tenant/TenantVehiclesPage';
import { TenantCategoriesPage } from './pages/tenant/TenantCategoriesPage';
import { TenantBranchesPage } from './pages/tenant/TenantBranchesPage';
import { TenantBookingsPage } from './pages/tenant/TenantBookingsPage';
import { TenantBookingDetailPage } from './pages/tenant/TenantBookingDetailPage';
import { TenantPaymentsPage } from './pages/tenant/TenantPaymentsPage';
import { TenantCustomersPage } from './pages/tenant/TenantCustomersPage';
import { TenantReviewsPage } from './pages/tenant/TenantReviewsPage';
import { TenantStaffPage } from './pages/tenant/TenantStaffPage';
import { TenantReportsPage } from './pages/tenant/TenantReportsPage';
import { TenantSubscriptionPage } from './pages/tenant/TenantSubscriptionPage';
import { TenantProfileSettingsPage } from './pages/tenant/TenantProfileSettingsPage';
import { TenantAuditLogsPage } from './pages/tenant/TenantAuditLogsPage';

// Platform Super Admin Pages
import { PlatformLoginPage } from './pages/platform/PlatformLoginPage';
import { PlatformDashboardPage } from './pages/platform/PlatformDashboardPage';
import { PlatformTenantsPage } from './pages/platform/PlatformTenantsPage';
import { PlatformTenantDetailPage } from './pages/platform/PlatformTenantDetailPage';
import { PlatformPlansPage } from './pages/platform/PlatformPlansPage';
import { PlatformSubscriptionsPage } from './pages/platform/PlatformSubscriptionsPage';
import { PlatformInvoicesPage } from './pages/platform/PlatformInvoicesPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <PlatformAuthProvider>
            <Routes>
              {/* Global Discovery & Auth */}
              <Route path="/" element={<MarketplaceHomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/register-business" element={<RegisterBusinessPage />} />
              <Route
                path="/account"
                element={
                  <RequireUserAuth>
                    <CustomerProfilePage />
                  </RequireUserAuth>
                }
              />

              {/* WORKSPACE A: CUSTOMER WEBSITE (Scoped to :tenantSlug) */}
              <Route path="/t/:tenantSlug" element={<CustomerLayout />}>
                <Route index element={<CustomerHomePage />} />
                <Route path="vehicles" element={<VehicleListPage />} />
                <Route path="vehicles/:vehicleId" element={<VehicleDetailPage />} />
                <Route
                  path="bookings"
                  element={
                    <RequireUserAuth>
                      <CustomerBookingsPage />
                    </RequireUserAuth>
                  }
                />
                <Route
                  path="bookings/:bookingId"
                  element={
                    <RequireUserAuth>
                      <CustomerBookingDetailPage />
                    </RequireUserAuth>
                  }
                />
                <Route
                  path="payments"
                  element={
                    <RequireUserAuth>
                      <CustomerPaymentsPage />
                    </RequireUserAuth>
                  }
                />
                <Route
                  path="profile"
                  element={
                    <RequireUserAuth>
                      <CustomerProfilePage />
                    </RequireUserAuth>
                  }
                />
              </Route>

              {/* WORKSPACE B: TENANT ADMIN DASHBOARD (Scoped to /admin/:tenantSlug) */}
              <Route
                path="/admin/:tenantSlug"
                element={
                  <RequireTenantRole allowedRoles={['owner', 'admin', 'staff']}>
                    <TenantLayout />
                  </RequireTenantRole>
                }
              >
                <Route index element={<TenantDashboardPage />} />
                <Route path="vehicles" element={<TenantVehiclesPage />} />
                <Route path="categories" element={<TenantCategoriesPage />} />
                <Route path="branches" element={<TenantBranchesPage />} />
                <Route path="bookings" element={<TenantBookingsPage />} />
                <Route path="bookings/:bookingId" element={<TenantBookingDetailPage />} />
                <Route path="payments" element={<TenantPaymentsPage />} />
                <Route path="customers" element={<TenantCustomersPage />} />
                <Route path="reviews" element={<TenantReviewsPage />} />
                <Route path="staff" element={<TenantStaffPage />} />
                <Route path="reports" element={<TenantReportsPage />} />
                <Route path="subscription" element={<TenantSubscriptionPage />} />
                <Route path="profile" element={<TenantProfileSettingsPage />} />
                <Route path="audit-logs" element={<TenantAuditLogsPage />} />
              </Route>

              {/* WORKSPACE C: PLATFORM SUPER ADMIN DASHBOARD (/platform) */}
              <Route path="/platform/login" element={<PlatformLoginPage />} />
              <Route
                path="/platform"
                element={
                  <RequirePlatformAuth>
                    <PlatformLayout />
                  </RequirePlatformAuth>
                }
              >
                <Route index element={<PlatformDashboardPage />} />
                <Route path="tenants" element={<PlatformTenantsPage />} />
                <Route path="tenants/:tenantId" element={<PlatformTenantDetailPage />} />
                <Route path="plans" element={<PlatformPlansPage />} />
                <Route path="subscriptions" element={<PlatformSubscriptionsPage />} />
                <Route path="invoices" element={<PlatformInvoicesPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PlatformAuthProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

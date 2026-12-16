import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { RequireTenantRole, RequirePlatformAuth } from '../routes/RouteGuards';
import { AuthProvider } from '../context/AuthContext';
import { PlatformAuthProvider } from '../context/PlatformAuthContext';
import { storage } from '../utils/storage';
import { estimateRentalDays, formatCurrency, extractApiError } from '../utils/formatters';

describe('RentEasy Frontend Utility & Isolation Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('Formatting & Date Utilities', () => {
    it('calculates rental duration accurately matching backend policy', () => {
      // 1 day
      const d1 = '2026-06-01T10:00:00.000Z';
      const d2 = '2026-06-02T10:00:00.000Z';
      expect(estimateRentalDays(d1, d2)).toBe(1);

      // 3 days
      const d3 = '2026-06-04T10:00:00.000Z';
      expect(estimateRentalDays(d1, d3)).toBe(3);

      // Return before pickup returns 0
      expect(estimateRentalDays(d2, d1)).toBe(0);
    });

    it('formats currencies safely with fallback', () => {
      expect(formatCurrency(150, 'USD')).toContain('150.00');
      expect(formatCurrency(0, 'EUR')).toContain('0.00');
    });

    it('extracts structured backend API error responses', () => {
      const err = {
        response: {
          data: {
            success: false,
            error: {
              code: 'TENANT_NOT_ACTIVE',
              message: 'Tenant is not active',
              details: [],
            },
          },
        },
      };
      expect(extractApiError(err)).toBe('Tenant is not active');
    });
  });

  describe('Storage & Token Isolation', () => {
    it('isolates user tokens from platform tokens', () => {
      storage.setUserToken('jwt-user-abc');
      storage.setPlatformToken('jwt-platform-xyz');
      storage.setActiveTenantSlug('tenant-alpha');

      expect(storage.getUserToken()).toBe('jwt-user-abc');
      expect(storage.getPlatformToken()).toBe('jwt-platform-xyz');
      expect(storage.getActiveTenantSlug()).toBe('tenant-alpha');

      storage.clearUserToken();
      expect(storage.getUserToken()).toBeNull();
      // Platform token remains intact
      expect(storage.getPlatformToken()).toBe('jwt-platform-xyz');
    });
  });

  describe('Route Guards & Multi-Tenant Access Control', () => {
    it('blocks unauthenticated access to platform route', () => {
      render(
        <PlatformAuthProvider>
          <MemoryRouter initialEntries={['/platform']}>
            <Routes>
              <Route
                path="/platform"
                element={
                  <RequirePlatformAuth>
                    <div>Protected Platform Dashboard</div>
                  </RequirePlatformAuth>
                }
              />
              <Route path="/platform/login" element={<div>Platform Login Form</div>} />
            </Routes>
          </MemoryRouter>
        </PlatformAuthProvider>
      );

      // Should redirect to platform login
      expect(screen.getByText('Platform Login Form')).toBeInTheDocument();
      expect(screen.queryByText('Protected Platform Dashboard')).not.toBeInTheDocument();
    });

    it('blocks unauthenticated customer from accessing tenant admin', () => {
      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/test-tenant']}>
            <Routes>
              <Route
                path="/admin/:tenantSlug"
                element={
                  <RequireTenantRole allowedRoles={['owner', 'admin']}>
                    <div>Secret Admin Area</div>
                  </RequireTenantRole>
                }
              />
              <Route path="/login" element={<div>User Login Form</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      expect(screen.getByText('User Login Form')).toBeInTheDocument();
      expect(screen.queryByText('Secret Admin Area')).not.toBeInTheDocument();
    });
  });
});

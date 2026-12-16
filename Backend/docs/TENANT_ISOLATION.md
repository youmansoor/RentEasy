# RentEasy Backend — Tenant Isolation Specification

Tenant isolation is enforced at every layer of the request lifecycle (`middleware/tenantIsolation.js`, `middleware/auth.js`, and all controllers/services).

## 8-Step Isolation Pipeline

1. **Resolve Tenant**: `resolveTenant()` resolves the target tenant strictly from `:tenantSlug` route parameter, `X-Tenant-Slug` header, or verified `customDomain` (`req.hostname`). It **never** reads `tenantId` from `req.body` or `req.query`.
2. **Verify Existence**: Returns `404 TENANT_NOT_FOUND` if no matching tenant exists.
3. **Verify Active Status**: When `requireActive: true` (all business operations), rejects `Pending`, `Suspended`, `Rejected`, and `Closed` tenants with `403 TENANT_NOT_ACTIVE`.
4. **Authenticate Actor**: `authenticateUser` verifies the JWT `actorType === 'user'`, loads the `User` from MongoDB, and verifies `user.isActive === true`.
5. **Verify Membership**: `requireTenantMembership(...allowedRoles)` queries `TenantMembership` for `{ tenantId: req.tenant._id, userId: req.user._id, status: 'Active' }`. Cross-tenant requests fail with `403 TENANT_MEMBERSHIP_REQUIRED`.
6. **Validate Role**: Checks `membership.role` against `allowedRoles`. Unauthorized roles fail with `403 INSUFFICIENT_PERMISSIONS`.
7. **Attach Verified Context**: Sets `req.tenant`, `req.tenantId = req.tenant._id`, and `req.membership`.
8. **Scope All Database Operations**: Every query, update, delete, aggregation, and lookup includes `tenantId: req.tenantId` in its filter (e.g. `{ _id: req.params.vehicleId, tenantId: req.tenantId }`). Passing a valid ObjectId belonging to another tenant always returns `404`.

## Verified Guarantees

Automated integration tests (`tests/renteasy.integration.test.js`) verify:
- Cross-tenant vehicle, booking, customer, and payment access is blocked (403/404).
- Document ID manipulation across tenants fails with 404.
- Slug manipulation without membership fails with 403.
- Suspended tenants are blocked from all business operations (403).
- Public registration cannot elevate privileges to `admin`, `owner`, `staff`, or `platform_user`.

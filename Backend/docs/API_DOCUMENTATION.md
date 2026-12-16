# RentEasy Backend — API Documentation (`/api/v1`)

## Base URL & Conventions

- Base path: `/api/v1`
- Content type: `application/json` (except image uploads: `multipart/form-data`)
- Authentication: `Authorization: Bearer <JWT>`
- Success response envelope:
```json
{
  "success": true,
  "message": "...",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 }
}
```
- Error response envelope:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "details": []
  }
}
```

---

## 1. Health & Public Plans

- `GET /api/v1/health` — API health check.
- `GET /api/v1/plans` — List active SaaS subscription plans.

---

## 2. Authentication (`/api/v1/auth`)

- `POST /api/v1/auth/register` — Register global customer account. Body: `{ fullName, email, password, phone?, tenantSlug? }`. Public registration never assigns admin, staff, owner, or platform roles; if `tenantSlug` is provided and active, creates a `customer` membership.
- `POST /api/v1/auth/login` — User login. Body: `{ email, password }`. Returns `{ token, user, memberships }`.
- `POST /api/v1/auth/platform/login` — Platform Super Admin / Support login. Body: `{ email, password }`. Returns `{ token, platformUser }`.
- `GET /api/v1/auth/me` — Get current user profile & active tenant memberships (`Bearer` user token).
- `PATCH /api/v1/auth/me` — Update current user profile (`fullName`, `phone`, `avatarUrl`).
- `POST /api/v1/auth/change-password` — Change password (`currentPassword`, `newPassword`).

---

## 3. Tenant Onboarding & Profile (`/api/v1/tenants`)

- `POST /api/v1/tenants/register` — Register a new rental business (`Pending` status). Auto-generates unique `slug` and `businessCode`, creates/associates owner `User`, creates `owner` `TenantMembership`, and initializes `TenantSettings`.
- `GET /api/v1/tenants/:tenantSlug/public` — Public business details and booking settings for an `Active` tenant.
- `POST /api/v1/tenants/:tenantSlug/join` — Authenticated user joins an `Active` tenant as `customer`.
- `GET /api/v1/tenants/:tenantSlug/profile` — Get tenant profile and settings (`owner`, `admin`, `staff`).
- `PATCH /api/v1/tenants/:tenantSlug/profile` — Update tenant business profile (`owner`, `admin`).
- `PATCH /api/v1/tenants/:tenantSlug/settings` — Update tenant settings (`owner`, `admin`).
- `POST /api/v1/tenants/:tenantSlug/close` — Close tenant business (`owner`).

---

## 4. Fleet: Categories, Branches & Vehicles (`/api/v1/tenants/:tenantSlug/...`)

### Categories (`/categories`)
- `GET /` — List categories (`?includeInactive=true`).
- `GET /:categoryId` — Get category details.
- `POST /` — Create category (`owner`, `admin`, `staff`).
- `PATCH /:categoryId` — Update category (`owner`, `admin`, `staff`).
- `DELETE /:categoryId` — Delete or deactivate category (`owner`, `admin`).

### Branches (`/branches`)
- `GET /` — List branches (`?status=Active|Inactive`).
- `GET /:branchId` — Get branch details + assigned vehicle count.
- `POST /` — Create branch (`owner`, `admin`). Enforces `plan.limits.maxBranches`.
- `PATCH /:branchId` — Update branch (`owner`, `admin`).
- `DELETE /:branchId` — Delete or deactivate branch (`owner`, `admin`).
- `POST /:branchId/vehicles/:vehicleId` — Assign tenant vehicle to tenant branch (`owner`, `admin`, `staff`).

### Vehicles (`/vehicles`)
- `GET /` — List/search/filter vehicles (`search`, `categoryId`, `branchId`, `minPrice`, `maxPrice`, `fuelType`, `transmission`, `minSeats`, `availableOnly`, `sortBy`, `sortOrder`, `page`, `limit`).
- `GET /:vehicleId` — Get vehicle details.
- `POST /` — Add vehicle (`owner`, `admin`, `staff`). Enforces `plan.limits.maxVehicles` and unique `registrationNumber` per tenant.
- `PATCH /:vehicleId` — Update vehicle (`owner`, `admin`, `staff`).
- `PATCH /:vehicleId/availability` — Toggle availability (`{ isAvailable: boolean }`).
- `POST /:vehicleId/images` — Upload up to 10 images (`multipart/form-data`, field `images`, JPEG/PNG/WebP).
- `DELETE /:vehicleId/images/:imageId` — Remove a vehicle image.
- `DELETE /:vehicleId` — Deactivate vehicle (`owner`, `admin`).

---

## 5. Bookings (`/api/v1/tenants/:tenantSlug/bookings`)

### Rental Date Calculation & Date-Range Policy
- `returnDate` must be strictly after `pickupDate`.
- Duration is calculated in whole 24-hour days rounded up: `rentalDays = Math.max(1, Math.ceil((returnDate - pickupDate) / 86400000))`.
- Duration must satisfy `TenantSettings.minRentalDays` and `TenantSettings.maxRentalDays`.
- Total cost is always calculated server-side: `totalAmount = Number((rentalDays * vehicle.dailyPrice).toFixed(2))`.
- Overlap policy uses half-open intervals `[pickupDate, returnDate)`: two bookings overlap iff `existing.pickupDate < requestedReturnDate && existing.returnDate > requestedPickupDate`. Only `Confirmed` bookings block availability.
- Concurrent approval protection uses atomic compare-and-set (`Pending` -> `Confirmed`) with post-commit overlap verification and automatic rollback on race detection.

### Endpoints
- `POST /` — Create booking (`customer`, `owner`, `admin`, `staff`).
- `GET /my` — Customer's own bookings in this tenant.
- `GET /` — Admin/staff booking list (`?status=&vehicleId=&customerId=`).
- `GET /:bookingId` — Booking details (owner of booking or `owner`/`admin`/`staff`).
- `POST /:bookingId/approve` — Approve `Pending` booking -> `Confirmed` (`owner`, `admin`, `staff`).
- `POST /:bookingId/reject` — Reject `Pending` booking -> `Rejected` (`owner`, `admin`, `staff`).
- `POST /:bookingId/cancel` — Cancel `Pending`/`Confirmed` booking (`customer` own booking, or `owner`/`admin`/`staff`).
- `POST /:bookingId/complete` — Mark `Confirmed` booking -> `Completed` (`owner`, `admin`, `staff`).

---

## 6. Rental Payments (`/api/v1/tenants/:tenantSlug/payments`)

Manual payment record tracking (separate from RentEasy SaaS subscription invoices):
- `POST /` — Create payment record (`bookingId`, `amount`, `currency`, `paymentMethod`, `status`, `transactionReference`, `notes`). Customers can only create `Pending` records for their own bookings.
- `GET /my` — Customer payment history in this tenant.
- `GET /` — Tenant payment list (`owner`, `admin`, `staff`).
- `GET /:paymentId` — Payment details.
- `PATCH /:paymentId/status` — Update payment status (`Unpaid`, `Pending`, `Paid`, `Refunded`) and `transactionReference` (`owner`, `admin`, `staff`).

---

## 7. Reviews (`/api/v1/tenants/:tenantSlug/reviews` & `/vehicles/:vehicleId/reviews`)

- `GET /` — List published reviews (filterable by `vehicleId`).
- `POST /` — Submit review for a `Completed` booking owned by the customer (one review per booking).
- `PATCH /:reviewId` — Customer edits their own review.
- `DELETE /:reviewId` — Customer deletes own review, or `owner`/`admin` deletes any review in tenant.
- `PATCH /:reviewId/moderate` — Moderate review status (`Published`, `Hidden`, `Flagged`) (`owner`, `admin`).

---

## 8. Tenant Admin APIs (`/api/v1/tenants/:tenantSlug`)

- `GET /dashboard` — Business summary, revenue, recent bookings, subscription (`owner`, `admin`, `staff`).
- `GET /reports` — Bookings by status, payments by status, top-performing vehicles (`owner`, `admin`).
- `GET /customers` — List tenant customers (`owner`, `admin`, `staff`).
- `PATCH /customers/:membershipId/status` — Activate/suspend customer membership (`owner`, `admin`).
- `GET /staff` — List tenant staff/admins/owner (`owner`, `admin`).
- `POST /staff` — Add staff/admin (`owner`, `admin`). Enforces `plan.limits.maxStaff`.
- `PATCH /staff/:membershipId` — Update staff role/status/permissions (`owner`, `admin`).
- `GET /subscription` — View current plan, usage vs limits, and `PlatformInvoice` history (`owner`, `admin`).
- `GET /audit-logs` — Tenant-scoped audit logs (`owner`, `admin`).

---

## 9. Platform Super Admin APIs (`/api/v1/platform`)

Requires `PlatformUser` JWT (`super_admin` / `platform_support`):
- `GET /dashboard` — Platform-wide statistics and pending tenants.
- `GET /tenants` — List all tenants (`?status=&search=`).
- `GET /tenants/:tenantId` — Tenant details, subscription, usage.
- `POST /tenants/:tenantId/approve` — Approve `Pending` tenant -> `Active` (assigns trial/active subscription if plan specified/available).
- `POST /tenants/:tenantId/reject` — Reject `Pending` tenant.
- `POST /tenants/:tenantId/suspend` — Suspend tenant (blocks all tenant business operations).
- `POST /tenants/:tenantId/activate` — Reactivate suspended tenant.
- `GET /plans`, `POST /plans`, `PATCH /plans/:planId` — Manage SaaS plans.
- `GET /subscriptions`, `POST /subscriptions`, `PATCH /subscriptions/:subscriptionId` — Manage tenant subscriptions.
- `GET /invoices`, `POST /invoices`, `PATCH /invoices/:invoiceId/status` — Manage SaaS platform invoices.

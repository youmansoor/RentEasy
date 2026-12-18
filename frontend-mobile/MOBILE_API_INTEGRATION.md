# RentEasy Mobile — API Integration Contract

All requests target `/api/v1` and use the standard RentEasy envelope:
`{ "success": true, "message": "...", "data": { ... }, "meta": { ... } }`.

## Endpoints Used
| Feature | Method & Path | Notes |
|---|---|---|
| Register | `POST /auth/register` | Optional `tenantSlug` creates `customer` membership |
| Login | `POST /auth/login` | Returns `{ token, user, memberships }` |
| Profile | `GET /auth/me`, `PATCH /auth/me`, `POST /auth/change-password` | Global customer identity |
| Tenant Lookup | `GET /tenants/:tenantSlug/public` | Resolves active tenant details & booking settings |
| Join Tenant | `POST /tenants/:tenantSlug/join` | Creates `customer` membership in active tenant |
| Categories | `GET /tenants/:tenantSlug/categories` | Active categories |
| Branches | `GET /tenants/:tenantSlug/branches?status=Active` | Active pickup branches |
| Vehicles | `GET /tenants/:tenantSlug/vehicles`, `GET /tenants/:tenantSlug/vehicles/:vehicleId` | Search, filters, sort, pagination |
| Bookings | `POST /tenants/:tenantSlug/bookings`, `GET /bookings/my`, `GET /:id`, `POST /:id/cancel` | Server calculates `rentalDays` and `totalAmount` |
| Payments | `GET /tenants/:tenantSlug/payments/my`, `POST /tenants/:tenantSlug/payments` | Customers can only submit `Pending` manual records |
| Reviews | `GET /tenants/:tenantSlug/vehicles/:vehicleId/reviews`, `POST /tenants/:tenantSlug/reviews` | Only `Completed` bookings can be reviewed |

## Backend Gaps Identified (Documented, Not Fabricated)
1. **Public Tenant Directory (`GET /api/v1/tenants`)**: The backend does not expose a public list of all active tenants or a `businessCode` lookup endpoint (`resolveTenant` resolves by `slug` or `customDomain`). Therefore, Tenant Discovery resolves tenants by slug, shared URL (`/t/:slug`), QR payload, authorized memberships (`/auth/me`), and locally remembered recent tenants.
2. **Forgot/Reset Password**: Not present in `Backend/routes/authRoutes.js`; only authenticated `POST /auth/change-password` is supported.
3. **Online Payment Gateway**: Backend `RentalPayment` tracks manual payment records (`Cash`, `Bank Transfer`, `Card Terminal`, `Mobile Wallet`, `Other`). No live card gateway is fabricated.

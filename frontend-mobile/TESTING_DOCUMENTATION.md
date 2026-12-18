# RentEasy Mobile — Testing Documentation

## Running Automated Tests
```bash
cd frontend-mobile
flutter test
```

## Test Suites
- `test/core_utils_test.dart`: Slug/link/QR payload parsing, rental day calculation, currency formatting, and asset URL resolution.
- `test/models_test.dart`: JSON deserialization for `UserModel`, `TenantMembershipModel`, `TenantPublicPayload`, `VehicleModel`, `BookingModel`, `RentalPaymentModel`, and `ReviewModel`.
- `test/providers_multi_tenant_test.dart`:
  - Customer login, token persistence, session restoration, and `401` expired token cleanup.
  - Tenant switching from Tenant A to Tenant B clears Tenant A vehicles, bookings, and payments.
  - Suspended tenant (`403 TENANT_NOT_ACTIVE`) rejection without corrupting active tenant state.
  - Booking conflict (`409 BOOKING_CONFLICT`) error propagation.
- `test/widget_test.dart`: Widget rendering checks for `VehicleCard`, `BookingCard`, `StatusBadge`, and `EmptyStateView`.

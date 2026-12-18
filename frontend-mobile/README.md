# RentEasy Mobile — Customer Application (`frontend-mobile`)

A customer-facing Flutter mobile application for **RentEasy**, a Multi-Tenant Vehicle Rental Management System. It connects directly to the centralized Node.js/Express/MongoDB RentEasy backend (`/api/v1`) and shares the same REST APIs and data models as `frontend-web`.

## Key Features
- **Multi-Tenant Discovery & Switching**: Resolve active rental businesses by slug, shared link, or QR payload (`GET /api/v1/tenants/:tenantSlug/public`), view authorized memberships, and switch businesses with strict state isolation.
- **Global Customer Account**: Register, sign in, restore sessions via `flutter_secure_storage`, update profile, and change password.
- **Fleet Browsing & Filtering**: Search vehicles by name/brand/model, filter by category, branch, transmission, fuel type, price range, and availability, sort results, and paginate.
- **Vehicle Details & Reviews**: View vehicle image galleries, specifications, pickup branch info, rental terms, and published customer reviews.
- **Booking Workflow**: Select pickup/return dates with duration validation, preview estimated charges (backend remains final authority), submit booking requests, handle `409 BOOKING_CONFLICT`, view booking history, and cancel eligible bookings.
- **Rental Payment Records**: View payment records (`Unpaid`, `Pending`, `Paid`, `Refunded`) and submit manual payment references for staff verification.

## Documentation Index
- [SETUP_GUIDE.md](SETUP_GUIDE.md) — Prerequisites, dependencies, emulator/device setup, and build commands.
- [APP_CONFIGURATION.md](APP_CONFIGURATION.md) — API base URLs, Android cleartext HTTP, and runtime overrides.
- [MOBILE_ARCHITECTURE.md](MOBILE_ARCHITECTURE.md) — Folder structure, state management, routing, and tenant isolation.
- [MOBILE_API_INTEGRATION.md](MOBILE_API_INTEGRATION.md) — Backend endpoint mapping and missing/optional endpoint notes.
- [TESTING_DOCUMENTATION.md](TESTING_DOCUMENTATION.md) — Automated unit, multi-tenant isolation, and widget tests.

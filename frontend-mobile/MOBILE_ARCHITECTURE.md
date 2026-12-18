# RentEasy Mobile — Architecture

## Folder Structure
```text
lib/
├── core/
│   ├── config/        # Environment & asset URL resolution
│   ├── constants/     # API endpoints & storage keys
│   ├── errors/        # ApiException mapping Dio & backend error envelopes
│   ├── network/       # Centralized Dio ApiClient with JWT & X-Tenant-Slug interceptors
│   ├── storage/       # SecureStorageService & PreferencesService
│   ├── theme/         # Material 3 AppTheme & AppColors
│   └── utils/         # Formatters & SlugParser
├── models/            # Typed models matching Mongoose schemas
├── services/          # Centralized REST API service classes
├── providers/         # ChangeNotifier state providers (Auth, Tenant, Vehicle, Booking, Payment)
├── routes/            # GoRouter configuration with StatefulShellRoute
├── screens/           # Feature-organized customer screens
└── widgets/           # Reusable cards, badges, tenant switcher, navigation shell
```

## Multi-Tenant Isolation Strategy
1. `TenantProvider` resolves and validates the active tenant via `GET /api/v1/tenants/:slug/public`.
2. `ApiClient` attaches `Authorization: Bearer <token>` and `X-Tenant-Slug: <activeSlug>` headers.
3. Switching tenants via `TenantSessionCoordinator.switchTenant`:
   - Clears `VehicleProvider`, `BookingProvider`, and `PaymentProvider` state.
   - Clears previous tenant cache.
   - Resolves the new tenant from the backend and reloads fleet/categories/branches.

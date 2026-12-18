# RentEasy Mobile — App Configuration

## API Base URL Configuration (`lib/core/config/app_config.dart`)
- **Android (Default Dev)**: `http://10.0.2.2:5000/api/v1`
- **iOS / Desktop / Web (Default Dev)**: `http://localhost:5000/api/v1`
- **Runtime Override**: Stored in `SharedPreferences` under `renteasy_custom_api_base_url` and configurable via **Profile -> API Server URL**.

## Android Network Configuration
`android/app/src/main/AndroidManifest.xml` includes:
- `<uses-permission android:name="android.permission.INTERNET" />`
- `android:usesCleartextTraffic="true"` to allow local HTTP (`http://10.0.2.2:5000` and LAN IP) during development. For production HTTPS deployments, disable cleartext traffic or use `network_security_config.xml`.

## Storage & Security
- **Sensitive JWT Token**: Stored in `flutter_secure_storage` (`AndroidOptions(encryptedSharedPreferences: true)`).
- **Non-Sensitive Preferences**: Stored in `shared_preferences` (onboarding completion, active tenant slug, recent tenants, public tenant metadata cache, custom API URL).
- **Tenant Cache Isolation**: Public tenant cache keys are prefixed with `renteasy_cached_tenant_<slug>` and cleared on tenant switch or logout.

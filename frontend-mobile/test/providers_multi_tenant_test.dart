import 'dart:convert';
import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_mobile/core/network/api_client.dart';
import 'package:frontend_mobile/core/storage/preferences_service.dart';
import 'package:frontend_mobile/core/storage/secure_storage_service.dart';
import 'package:frontend_mobile/providers/auth_provider.dart';
import 'package:frontend_mobile/providers/booking_provider.dart';
import 'package:frontend_mobile/providers/payment_provider.dart';
import 'package:frontend_mobile/providers/tenant_provider.dart';
import 'package:frontend_mobile/providers/vehicle_provider.dart';
import 'package:frontend_mobile/services/auth_service.dart';
import 'package:frontend_mobile/services/booking_service.dart';
import 'package:frontend_mobile/services/branch_service.dart';
import 'package:frontend_mobile/services/category_service.dart';
import 'package:frontend_mobile/services/payment_service.dart';
import 'package:frontend_mobile/services/tenant_service.dart';
import 'package:frontend_mobile/services/vehicle_service.dart';
import 'package:shared_preferences/shared_preferences.dart';

class InMemorySecureStorage extends SecureStorageService {
  String? _token;

  @override
  Future<void> saveToken(String token) async => _token = token;

  @override
  Future<String?> getToken() async => _token;

  @override
  Future<void> deleteToken() async => _token = null;
}

class MockHttpAdapter implements HttpClientAdapter {
  final Future<ResponseBody> Function(RequestOptions options) handler;

  MockHttpAdapter(this.handler);

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) =>
      handler(options);

  @override
  void close({bool force = false}) {}
}

ResponseBody jsonResponse(Map<String, dynamic> body, {int statusCode = 200}) {
  return ResponseBody.fromString(
    jsonEncode(body),
    statusCode,
    headers: {
      Headers.contentTypeHeader: ['application/json'],
    },
  );
}

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('Auth & Multi-Tenant Isolation Tests', () {
    test('login persists token, restores session, and clears on 401', () async {
      final secureStorage = InMemorySecureStorage();
      final prefs = PreferencesService();
      bool expireNext = false;

      final dio = Dio(BaseOptions(baseUrl: 'http://localhost:5000/api/v1'));
      dio.httpClientAdapter = MockHttpAdapter((options) async {
        if (options.path == '/auth/login') {
          return jsonResponse({
            'success': true,
            'message': 'Login successful',
            'data': {
              'token': 'jwt_token_123',
              'user': {
                'id': 'u1',
                'fullName': 'John Customer',
                'email': 'john@test.com',
              },
              'memberships': [
                {
                  '_id': 'm1',
                  'userId': 'u1',
                  'role': 'customer',
                  'status': 'Active',
                  'tenantId': {
                    '_id': 't1',
                    'name': 'ABC Rent A Car',
                    'slug': 'abc-rent-a-car',
                    'status': 'Active',
                  },
                },
              ],
            },
          });
        }
        if (options.path == '/auth/me') {
          if (expireNext) {
            return jsonResponse({
              'success': false,
              'error': {'code': 'INVALID_TOKEN', 'message': 'Token expired'},
            }, statusCode: 401);
          }
          return jsonResponse({
            'success': true,
            'data': {
              'user': {
                'id': 'u1',
                'fullName': 'John Customer',
                'email': 'john@test.com',
              },
              'memberships': [],
            },
          });
        }
        return jsonResponse({'success': true, 'data': {}});
      });

      final apiClient = ApiClient(secureStorage: secureStorage, dio: dio);
      final authProvider = AuthProvider(
        authService: AuthService(apiClient),
        secureStorage: secureStorage,
        preferences: prefs,
      );

      final loggedIn = await authProvider.login(
        email: 'john@test.com',
        password: 'Password123',
      );
      expect(loggedIn, isTrue);
      expect(await secureStorage.getToken(), 'jwt_token_123');
      expect(authProvider.hasMembershipFor('abc-rent-a-car'), isTrue);

      // Simulate app restart with valid token
      final restored = AuthProvider(
        authService: AuthService(apiClient),
        secureStorage: secureStorage,
        preferences: prefs,
      );
      await restored.restoreSession();
      expect(restored.isAuthenticated, isTrue);

      // Simulate expired token on restore
      expireNext = true;
      await restored.restoreSession();
      expect(restored.isAuthenticated, isFalse);
      expect(await secureStorage.getToken(), isNull);
    });

    test('switching tenants clears stale vehicles, bookings, and payments',
        () async {
      final secureStorage = InMemorySecureStorage();
      await secureStorage.saveToken('jwt_token_abc');
      final prefs = PreferencesService();

      final dio = Dio(BaseOptions(baseUrl: 'http://localhost:5000/api/v1'));
      dio.httpClientAdapter = MockHttpAdapter((options) async {
        if (options.path == '/tenants/tenant-a/public') {
          return jsonResponse({
            'success': true,
            'data': {
              'tenant': {
                'id': 'ta',
                'name': 'Tenant A Rentals',
                'slug': 'tenant-a',
                'status': 'Active',
              },
              'settings': {'currency': 'USD'},
            },
          });
        }
        if (options.path == '/tenants/tenant-b/public') {
          return jsonResponse({
            'success': true,
            'data': {
              'tenant': {
                'id': 'tb',
                'name': 'Tenant B Bikes',
                'slug': 'tenant-b',
                'status': 'Active',
              },
              'settings': {'currency': 'EUR'},
            },
          });
        }
        if (options.path == '/tenants/suspended-co/public') {
          return jsonResponse({
            'success': false,
            'error': {
              'code': 'TENANT_NOT_ACTIVE',
              'message': 'Tenant is currently Suspended',
            },
          }, statusCode: 403);
        }
        if (options.path == '/tenants/tenant-a/vehicles') {
          return jsonResponse({
            'success': true,
            'data': {
              'vehicles': [
                {
                  '_id': 'va1',
                  'tenantId': 'ta',
                  'name': 'Tenant A Sedan',
                  'brand': 'Honda',
                  'model': 'Civic',
                  'dailyPrice': 50,
                  'fuelType': 'Petrol',
                  'transmission': 'Automatic',
                  'seatingCapacity': 5,
                },
              ],
            },
          });
        }
        if (options.path == '/tenants/tenant-b/vehicles') {
          return jsonResponse({
            'success': true,
            'data': {
              'vehicles': [
                {
                  '_id': 'vb1',
                  'tenantId': 'tb',
                  'name': 'Tenant B Scooter',
                  'brand': 'Yamaha',
                  'model': 'NMAX',
                  'dailyPrice': 25,
                  'fuelType': 'Petrol',
                  'transmission': 'Automatic',
                  'seatingCapacity': 2,
                },
              ],
            },
          });
        }
        if (options.path == '/tenants/tenant-a/bookings/my') {
          return jsonResponse({
            'success': true,
            'data': {
              'bookings': [
                {
                  '_id': 'bka1',
                  'tenantId': 'ta',
                  'bookingCode': 'BK-A1',
                  'customerId': 'u1',
                  'pickupDate': '2026-12-20T09:00:00Z',
                  'returnDate': '2026-12-22T09:00:00Z',
                  'rentalDays': 2,
                  'dailyRate': 50,
                  'totalAmount': 100,
                  'status': 'Confirmed',
                },
              ],
            },
          });
        }
        if (options.path == '/tenants/tenant-a/payments/my') {
          return jsonResponse({
            'success': true,
            'data': {
              'payments': [
                {
                  '_id': 'pa1',
                  'tenantId': 'ta',
                  'amount': 100,
                  'currency': 'USD',
                  'status': 'Paid',
                },
              ],
            },
          });
        }
        return jsonResponse({'success': true, 'data': {}});
      });

      final apiClient = ApiClient(secureStorage: secureStorage, dio: dio);
      final tenantProvider = TenantProvider(
        tenantService: TenantService(apiClient),
        preferences: prefs,
        apiClient: apiClient,
      );
      final vehicleProvider = VehicleProvider(
        vehicleService: VehicleService(apiClient),
        categoryService: CategoryService(apiClient),
        branchService: BranchService(apiClient),
      );
      final bookingProvider = BookingProvider(BookingService(apiClient));
      final paymentProvider = PaymentProvider(PaymentService(apiClient));

      // Load Tenant A
      expect(await tenantProvider.selectTenantBySlug('tenant-a'), isTrue);
      await vehicleProvider.initializeForTenant('tenant-a');
      await bookingProvider.loadMyBookings('tenant-a');
      await paymentProvider.loadMyPayments('tenant-a');

      expect(vehicleProvider.vehicles.single.name, 'Tenant A Sedan');
      expect(bookingProvider.bookings.single.bookingCode, 'BK-A1');
      expect(paymentProvider.payments.single.id, 'pa1');

      // Switch to Tenant B: clear stale Tenant A state
      vehicleProvider.clearTenantData();
      bookingProvider.clearTenantData();
      paymentProvider.clearTenantData();
      expect(await tenantProvider.selectTenantBySlug('tenant-b'), isTrue);
      await vehicleProvider.initializeForTenant('tenant-b');

      expect(tenantProvider.activeTenant?.name, 'Tenant B Bikes');
      expect(vehicleProvider.vehicles.single.name, 'Tenant B Scooter');
      expect(bookingProvider.bookings, isEmpty);
      expect(paymentProvider.payments, isEmpty);

      // Suspended tenant is rejected cleanly
      expect(await tenantProvider.selectTenantBySlug('suspended-co'), isFalse);
      expect(tenantProvider.error, contains('Suspended'));
      // Active tenant remains Tenant B
      expect(tenantProvider.activeSlug, 'tenant-b');
    });

    test('booking conflict 409 surfaces backend error message', () async {
      final secureStorage = InMemorySecureStorage();
      await secureStorage.saveToken('jwt_token');
      final dio = Dio(BaseOptions(baseUrl: 'http://localhost:5000/api/v1'));
      dio.httpClientAdapter = MockHttpAdapter((options) async {
        return jsonResponse({
          'success': false,
          'error': {
            'code': 'BOOKING_CONFLICT',
            'message': 'Vehicle is already booked for the selected date range',
          },
        }, statusCode: 409);
      });

      final apiClient = ApiClient(secureStorage: secureStorage, dio: dio);
      final bookingProvider = BookingProvider(BookingService(apiClient));

      final result = await bookingProvider.createBooking(
        'tenant-a',
        vehicleId: 'v1',
        pickupDate: DateTime.utc(2026, 12, 20),
        returnDate: DateTime.utc(2026, 12, 22),
      );
      expect(result, isNull);
      expect(bookingProvider.error,
          'Vehicle is already booked for the selected date range');
    });
  });
}

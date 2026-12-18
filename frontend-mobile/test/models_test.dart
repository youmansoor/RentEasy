import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_mobile/models/booking_model.dart';
import 'package:frontend_mobile/models/payment_model.dart';
import 'package:frontend_mobile/models/review_model.dart';
import 'package:frontend_mobile/models/tenant_model.dart';
import 'package:frontend_mobile/models/user_model.dart';
import 'package:frontend_mobile/models/vehicle_model.dart';

void main() {
  group('Backend Model Serialization', () {
    test('UserModel and TenantMembershipModel parse auth payload', () {
      final user = UserModel.fromJson({
        'id': 'u1',
        'fullName': 'John Doe',
        'email': 'john@example.com',
        'phone': '+1234567890',
        'isActive': true,
      });
      expect(user.id, 'u1');
      expect(user.fullName, 'John Doe');

      final membership = TenantMembershipModel.fromJson({
        '_id': 'm1',
        'userId': 'u1',
        'role': 'customer',
        'status': 'Active',
        'tenantId': {
          '_id': 't1',
          'name': 'ABC Rent A Car',
          'slug': 'abc-rent-a-car',
          'businessCode': 'ABC01',
          'status': 'Active',
          'logoUrl': '/uploads/logo.png',
        },
      });
      expect(membership.isActive, isTrue);
      expect(membership.tenant?.slug, 'abc-rent-a-car');
      expect(membership.role, 'customer');
    });

    test('TenantPublicPayload parses tenant and settings', () {
      final payload = TenantPublicPayload.fromJson({
        'tenant': {
          'id': 't1',
          'name': 'City Car Rentals',
          'slug': 'city-car-rentals',
          'city': 'Austin',
          'country': 'USA',
          'status': 'Active',
        },
        'settings': {
          'currency': 'USD',
          'minRentalDays': 2,
          'maxRentalDays': 30,
          'bookingTerms': 'Valid driver license required.',
        },
      });
      expect(payload.tenant.locationLabel, 'Austin, USA');
      expect(payload.settings.minRentalDays, 2);
      expect(payload.settings.maxRentalDays, 30);
    });

    test('VehicleModel parses nested category, branch, and images', () {
      final vehicle = VehicleModel.fromJson({
        '_id': 'v1',
        'tenantId': 't1',
        'name': 'Toyota Camry Hybrid',
        'brand': 'Toyota',
        'model': 'Camry',
        'year': 2025,
        'dailyPrice': 65.0,
        'fuelType': 'Hybrid',
        'transmission': 'Automatic',
        'seatingCapacity': 5,
        'isAvailable': true,
        'averageRating': 4.8,
        'reviewCount': 12,
        'categoryId': {'_id': 'c1', 'name': 'Sedans', 'slug': 'sedans'},
        'branchId': {'_id': 'b1', 'name': 'Airport Branch', 'code': 'AIR'},
        'images': [
          {'_id': 'img1', 'url': '/uploads/vehicles/t1/camry.jpg'},
        ],
      });
      expect(vehicle.category?.name, 'Sedans');
      expect(vehicle.branch?.name, 'Airport Branch');
      expect(vehicle.primaryImageUrl, '/uploads/vehicles/t1/camry.jpg');
    });

    test('BookingModel enforces cancel and review eligibility flags', () {
      final pending = BookingModel.fromJson({
        '_id': 'bk1',
        'tenantId': 't1',
        'bookingCode': 'BK-1001',
        'customerId': 'u1',
        'pickupDate': '2026-12-20T09:00:00.000Z',
        'returnDate': '2026-12-22T09:00:00.000Z',
        'rentalDays': 2,
        'dailyRate': 50,
        'totalAmount': 100,
        'status': 'Pending',
      });
      expect(pending.canCancel, isTrue);
      expect(pending.canReview, isFalse);

      final completed = BookingModel.fromJson({
        '_id': 'bk2',
        'tenantId': 't1',
        'bookingCode': 'BK-1002',
        'customerId': 'u1',
        'pickupDate': '2026-12-10T09:00:00.000Z',
        'returnDate': '2026-12-12T09:00:00.000Z',
        'rentalDays': 2,
        'dailyRate': 50,
        'totalAmount': 100,
        'status': 'Completed',
      });
      expect(completed.canCancel, isFalse);
      expect(completed.canReview, isTrue);
    });

    test('RentalPaymentModel and ReviewModel parse cleanly', () {
      final payment = RentalPaymentModel.fromJson({
        '_id': 'p1',
        'tenantId': 't1',
        'bookingId': {'_id': 'bk1', 'bookingCode': 'BK-1001'},
        'amount': 100,
        'currency': 'USD',
        'paymentMethod': 'Bank Transfer',
        'status': 'Paid',
        'transactionReference': 'TXN-999',
      });
      expect(payment.booking?.bookingCode, 'BK-1001');
      expect(payment.status, 'Paid');

      final review = ReviewModel.fromJson({
        '_id': 'r1',
        'tenantId': 't1',
        'vehicleId': 'v1',
        'bookingId': 'bk2',
        'customerId': {'_id': 'u1', 'fullName': 'John Doe'},
        'rating': 5,
        'comment': 'Great car!',
      });
      expect(review.customer?.fullName, 'John Doe');
      expect(review.rating, 5);
    });
  });
}

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_mobile/core/theme/app_theme.dart';
import 'package:frontend_mobile/models/booking_model.dart';
import 'package:frontend_mobile/models/vehicle_model.dart';
import 'package:frontend_mobile/widgets/booking/booking_card.dart';
import 'package:frontend_mobile/widgets/common/empty_state_view.dart';
import 'package:frontend_mobile/widgets/common/status_badge.dart';
import 'package:frontend_mobile/widgets/vehicle/vehicle_card.dart';

void main() {
  testWidgets('VehicleCard displays vehicle details and price', (tester) async {
    final vehicle = VehicleModel.fromJson({
      '_id': 'v1',
      'tenantId': 't1',
      'name': 'Tesla Model 3',
      'brand': 'Tesla',
      'model': 'Model 3',
      'year': 2026,
      'dailyPrice': 95,
      'fuelType': 'Electric',
      'transmission': 'Automatic',
      'seatingCapacity': 5,
      'isAvailable': true,
    });

    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.lightTheme(),
        home: Scaffold(
          body: VehicleCard(
            vehicle: vehicle,
            currency: 'USD',
            onTap: () {},
          ),
        ),
      ),
    );

    expect(find.text('Tesla Model 3'), findsOneWidget);
    expect(find.text('Available'), findsOneWidget);
    expect(find.text('Electric'), findsOneWidget);
  });

  testWidgets('BookingCard displays booking reference and status',
      (tester) async {
    final booking = BookingModel.fromJson({
      '_id': 'b1',
      'tenantId': 't1',
      'bookingCode': 'BK-777',
      'customerId': 'u1',
      'vehicleId': {'_id': 'v1', 'name': 'Ford Mustang'},
      'pickupDate': '2026-12-20T09:00:00Z',
      'returnDate': '2026-12-23T09:00:00Z',
      'rentalDays': 3,
      'dailyRate': 80,
      'totalAmount': 240,
      'status': 'Confirmed',
    });

    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.lightTheme(),
        home: Scaffold(
          body: BookingCard(
            booking: booking,
            businessName: 'ABC Rent A Car',
            currency: 'USD',
            onTap: () {},
          ),
        ),
      ),
    );

    expect(find.textContaining('BK-777'), findsOneWidget);
    expect(find.text('Ford Mustang'), findsOneWidget);
    expect(find.text('Confirmed'), findsOneWidget);
  });

  testWidgets('StatusBadge and EmptyStateView render properly', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.lightTheme(),
        home: Scaffold(
          body: Column(
            children: const [
              StatusBadge(status: 'Pending'),
              Expanded(
                child: EmptyStateView(
                  icon: Icons.directions_car,
                  title: 'No Vehicles',
                  subtitle: 'Nothing found',
                ),
              ),
            ],
          ),
        ),
      ),
    );

    expect(find.text('Pending'), findsOneWidget);
    expect(find.text('No Vehicles'), findsOneWidget);
  });
}

import 'package:flutter_test/flutter_test.dart';
import 'package:frontend_mobile/core/config/app_config.dart';
import 'package:frontend_mobile/core/utils/formatters.dart';
import 'package:frontend_mobile/core/utils/slug_parser.dart';

void main() {
  group('SlugParser', () {
    test('extracts raw slug and normalizes case', () {
      expect(SlugParser.extractSlug('  ABC-Rent-A-Car  '), 'abc-rent-a-car');
    });

    test('extracts slug from web storefront URL', () {
      expect(
        SlugParser.extractSlug('https://renteasy.app/t/city-car-rentals/vehicles'),
        'city-car-rentals',
      );
    });

    test('extracts slug from custom scheme deep link', () {
      expect(
        SlugParser.extractSlug('renteasy://t/fastbike-rentals'),
        'fastbike-rentals',
      );
    });

    test('extracts slug from QR JSON payload', () {
      expect(
        SlugParser.extractSlug('{"tenantSlug":"premium-vehicles"}'),
        'premium-vehicles',
      );
    });

    test('rejects empty or invalid characters', () {
      expect(SlugParser.extractSlug('   '), isNull);
      expect(SlugParser.extractSlug('bad/slug!@#'), isNull);
    });
  });

  group('Formatters', () {
    test('calculateRentalDays rounds up partial 24h periods to whole days', () {
      final pickup = DateTime.utc(2026, 12, 20, 10, 0);
      final returnSame = DateTime.utc(2026, 12, 20, 10, 0);
      final return12h = DateTime.utc(2026, 12, 20, 22, 0);
      final return25h = DateTime.utc(2026, 12, 21, 11, 0);

      expect(Formatters.calculateRentalDays(pickup, returnSame), 0);
      expect(Formatters.calculateRentalDays(pickup, return12h), 1);
      expect(Formatters.calculateRentalDays(pickup, return25h), 2);
    });

    test('currency formats USD cleanly', () {
      expect(Formatters.currency(125.5, currency: 'USD'), contains('125.50'));
    });
  });

  group('AppConfig.resolveAssetUrl', () {
    test('resolves relative backend upload paths and keeps absolute URLs', () {
      AppConfig.setCustomBaseUrl('http://10.0.2.2:5000/api/v1');
      expect(
        AppConfig.resolveAssetUrl('/uploads/vehicles/t1/car.jpg'),
        'http://10.0.2.2:5000/uploads/vehicles/t1/car.jpg',
      );
      expect(
        AppConfig.resolveAssetUrl('https://cdn.example.com/logo.png'),
        'https://cdn.example.com/logo.png',
      );
      AppConfig.setCustomBaseUrl('');
    });
  });
}

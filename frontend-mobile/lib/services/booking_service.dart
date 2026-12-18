import '../core/constants/api_constants.dart';
import '../core/network/api_client.dart';
import '../models/booking_model.dart';

class BookingService {
  final ApiClient _client;

  BookingService(this._client);

  Future<BookingModel> createBooking(
    String tenantSlug, {
    required String vehicleId,
    required DateTime pickupDate,
    required DateTime returnDate,
    String notes = '',
  }) async {
    final res = await _client.post(
      ApiConstants.bookings(tenantSlug),
      data: {
        'vehicleId': vehicleId,
        'pickupDate': pickupDate.toUtc().toIso8601String(),
        'returnDate': returnDate.toUtc().toIso8601String(),
        if (notes.trim().isNotEmpty) 'notes': notes.trim(),
      },
    );
    return BookingModel.fromJson(
        res.data['booking'] as Map<String, dynamic>? ?? {});
  }

  Future<({List<BookingModel> bookings, PaginationMeta? meta})> listMyBookings(
    String tenantSlug, {
    String? status,
    int page = 1,
    int limit = 20,
  }) async {
    final res = await _client.get(
      ApiConstants.myBookings(tenantSlug),
      queryParameters: {
        if (status != null && status.isNotEmpty) 'status': status,
        'page': page,
        'limit': limit,
      },
    );
    final raw = res.data['bookings'];
    final bookings = raw is List
        ? raw
            .whereType<Map<String, dynamic>>()
            .map(BookingModel.fromJson)
            .toList()
        : <BookingModel>[];
    return (bookings: bookings, meta: res.meta);
  }

  Future<BookingModel> getBookingDetails(
    String tenantSlug,
    String bookingId,
  ) async {
    final res =
        await _client.get(ApiConstants.bookingDetails(tenantSlug, bookingId));
    return BookingModel.fromJson(
        res.data['booking'] as Map<String, dynamic>? ?? {});
  }

  Future<BookingModel> cancelBooking(
    String tenantSlug,
    String bookingId, {
    String cancellationReason = '',
  }) async {
    final res = await _client.post(
      ApiConstants.cancelBooking(tenantSlug, bookingId),
      data: {
        if (cancellationReason.trim().isNotEmpty)
          'cancellationReason': cancellationReason.trim(),
      },
    );
    return BookingModel.fromJson(
        res.data['booking'] as Map<String, dynamic>? ?? {});
  }
}

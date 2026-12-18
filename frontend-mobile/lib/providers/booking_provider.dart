import 'package:flutter/foundation.dart';
import '../core/errors/api_exception.dart';
import '../models/booking_model.dart';
import '../services/booking_service.dart';

class BookingProvider extends ChangeNotifier {
  final BookingService _bookingService;

  String? _loadedTenantSlug;
  List<BookingModel> _bookings = [];
  String? _statusFilter;
  bool _isLoading = false;
  bool _isSubmitting = false;
  String? _error;

  BookingProvider(this._bookingService);

  List<BookingModel> get bookings => List.unmodifiable(_bookings);
  String? get statusFilter => _statusFilter;
  bool get isLoading => _isLoading;
  bool get isSubmitting => _isSubmitting;
  String? get error => _error;

  void clearTenantData() {
    _loadedTenantSlug = null;
    _bookings = [];
    _statusFilter = null;
    _error = null;
    notifyListeners();
  }

  Future<void> loadMyBookings(
    String tenantSlug, {
    String? status,
  }) async {
    final normalized = tenantSlug.trim().toLowerCase();
    if (_loadedTenantSlug != normalized) {
      _bookings = [];
      _loadedTenantSlug = normalized;
    }
    _statusFilter = status;
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _bookingService.listMyBookings(
        normalized,
        status: status,
      );
      if (_loadedTenantSlug != normalized) return;
      _bookings = result.bookings;
      _isLoading = false;
      notifyListeners();
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
    } catch (_) {
      _error = 'Failed to load your bookings.';
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<BookingModel?> createBooking(
    String tenantSlug, {
    required String vehicleId,
    required DateTime pickupDate,
    required DateTime returnDate,
    String notes = '',
  }) async {
    if (_isSubmitting) return null;
    _isSubmitting = true;
    _error = null;
    notifyListeners();

    try {
      final booking = await _bookingService.createBooking(
        tenantSlug,
        vehicleId: vehicleId,
        pickupDate: pickupDate,
        returnDate: returnDate,
        notes: notes,
      );
      _isSubmitting = false;
      notifyListeners();
      return booking;
    } on ApiException catch (e) {
      _error = e.message;
      _isSubmitting = false;
      notifyListeners();
      return null;
    } catch (_) {
      _error = 'Failed to submit booking.';
      _isSubmitting = false;
      notifyListeners();
      return null;
    }
  }

  Future<bool> cancelBooking(
    String tenantSlug,
    String bookingId, {
    String reason = '',
  }) async {
    _isSubmitting = true;
    _error = null;
    notifyListeners();

    try {
      final updated = await _bookingService.cancelBooking(
        tenantSlug,
        bookingId,
        cancellationReason: reason,
      );
      final idx = _bookings.indexWhere((b) => b.id == bookingId);
      if (idx != -1) {
        _bookings[idx] = updated;
      }
      _isSubmitting = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _isSubmitting = false;
      notifyListeners();
      return false;
    } catch (_) {
      _error = 'Failed to cancel booking.';
      _isSubmitting = false;
      notifyListeners();
      return false;
    }
  }

  Future<BookingModel?> getBookingDetails(
      String tenantSlug, String bookingId) async {
    try {
      return await _bookingService.getBookingDetails(tenantSlug, bookingId);
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
      return null;
    } catch (_) {
      _error = 'Unable to load booking details.';
      notifyListeners();
      return null;
    }
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}

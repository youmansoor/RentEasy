import 'package:flutter/foundation.dart';
import '../core/errors/api_exception.dart';
import '../models/payment_model.dart';
import '../services/payment_service.dart';

class PaymentProvider extends ChangeNotifier {
  final PaymentService _paymentService;

  String? _loadedTenantSlug;
  List<RentalPaymentModel> _payments = [];
  String? _statusFilter;
  bool _isLoading = false;
  bool _isSubmitting = false;
  String? _error;

  PaymentProvider(this._paymentService);

  List<RentalPaymentModel> get payments => List.unmodifiable(_payments);
  String? get statusFilter => _statusFilter;
  bool get isLoading => _isLoading;
  bool get isSubmitting => _isSubmitting;
  String? get error => _error;

  void clearTenantData() {
    _loadedTenantSlug = null;
    _payments = [];
    _statusFilter = null;
    _error = null;
    notifyListeners();
  }

  Future<void> loadMyPayments(
    String tenantSlug, {
    String? status,
  }) async {
    final normalized = tenantSlug.trim().toLowerCase();
    if (_loadedTenantSlug != normalized) {
      _payments = [];
      _loadedTenantSlug = normalized;
    }
    _statusFilter = status;
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _paymentService.listMyPayments(
        normalized,
        status: status,
      );
      if (_loadedTenantSlug != normalized) return;
      _payments = result.payments;
      _isLoading = false;
      notifyListeners();
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
    } catch (_) {
      _error = 'Failed to load payment records.';
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<RentalPaymentModel?> recordPendingPayment(
    String tenantSlug, {
    required String bookingId,
    required double amount,
    required String currency,
    required String paymentMethod,
    String transactionReference = '',
    String notes = '',
  }) async {
    _isSubmitting = true;
    _error = null;
    notifyListeners();

    try {
      final created = await _paymentService.recordPendingPayment(
        tenantSlug,
        bookingId: bookingId,
        amount: amount,
        currency: currency,
        paymentMethod: paymentMethod,
        transactionReference: transactionReference,
        notes: notes,
      );
      _payments = [created, ..._payments];
      _isSubmitting = false;
      notifyListeners();
      return created;
    } on ApiException catch (e) {
      _error = e.message;
      _isSubmitting = false;
      notifyListeners();
      return null;
    } catch (_) {
      _error = 'Failed to submit payment record.';
      _isSubmitting = false;
      notifyListeners();
      return null;
    }
  }
}

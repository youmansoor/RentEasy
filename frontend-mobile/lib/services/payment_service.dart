import '../core/constants/api_constants.dart';
import '../core/network/api_client.dart';
import '../models/payment_model.dart';

class PaymentService {
  final ApiClient _client;

  PaymentService(this._client);

  Future<({List<RentalPaymentModel> payments, PaginationMeta? meta})>
      listMyPayments(
    String tenantSlug, {
    String? status,
    int page = 1,
    int limit = 20,
  }) async {
    final res = await _client.get(
      ApiConstants.myPayments(tenantSlug),
      queryParameters: {
        if (status != null && status.isNotEmpty) 'status': status,
        'page': page,
        'limit': limit,
      },
    );
    final raw = res.data['payments'];
    final payments = raw is List
        ? raw
            .whereType<Map<String, dynamic>>()
            .map(RentalPaymentModel.fromJson)
            .toList()
        : <RentalPaymentModel>[];
    return (payments: payments, meta: res.meta);
  }

  Future<RentalPaymentModel> getPaymentDetails(
    String tenantSlug,
    String paymentId,
  ) async {
    final res =
        await _client.get(ApiConstants.paymentDetails(tenantSlug, paymentId));
    return RentalPaymentModel.fromJson(
        res.data['payment'] as Map<String, dynamic>? ?? {});
  }

  Future<RentalPaymentModel> recordPendingPayment(
    String tenantSlug, {
    required String bookingId,
    required double amount,
    required String currency,
    required String paymentMethod,
    String transactionReference = '',
    String notes = '',
  }) async {
    final res = await _client.post(
      ApiConstants.payments(tenantSlug),
      data: {
        'bookingId': bookingId,
        'amount': amount,
        'currency': currency,
        'paymentMethod': paymentMethod,
        'status': 'Pending',
        if (transactionReference.trim().isNotEmpty)
          'transactionReference': transactionReference.trim(),
        if (notes.trim().isNotEmpty) 'notes': notes.trim(),
      },
    );
    return RentalPaymentModel.fromJson(
        res.data['payment'] as Map<String, dynamic>? ?? {});
  }
}

class PaymentBookingRef {
  final String id;
  final String bookingCode;
  final DateTime? pickupDate;
  final DateTime? returnDate;
  final double totalAmount;
  final String status;

  const PaymentBookingRef({
    required this.id,
    required this.bookingCode,
    this.pickupDate,
    this.returnDate,
    this.totalAmount = 0,
    this.status = '',
  });

  factory PaymentBookingRef.fromJson(Map<String, dynamic> json) {
    return PaymentBookingRef(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      bookingCode: (json['bookingCode'] ?? '').toString(),
      pickupDate: json['pickupDate'] != null
          ? DateTime.tryParse(json['pickupDate'].toString())
          : null,
      returnDate: json['returnDate'] != null
          ? DateTime.tryParse(json['returnDate'].toString())
          : null,
      totalAmount: (json['totalAmount'] as num?)?.toDouble() ?? 0,
      status: (json['status'] ?? '').toString(),
    );
  }
}

class RentalPaymentModel {
  final String id;
  final String tenantId;
  final PaymentBookingRef? booking;
  final String bookingIdRaw;
  final double amount;
  final String currency;
  final String paymentMethod;
  final String status;
  final String transactionReference;
  final String notes;
  final DateTime? paidAt;
  final DateTime? refundedAt;
  final DateTime? createdAt;

  const RentalPaymentModel({
    required this.id,
    required this.tenantId,
    this.booking,
    this.bookingIdRaw = '',
    required this.amount,
    this.currency = 'USD',
    this.paymentMethod = 'Cash',
    this.status = 'Pending',
    this.transactionReference = '',
    this.notes = '',
    this.paidAt,
    this.refundedAt,
    this.createdAt,
  });

  factory RentalPaymentModel.fromJson(Map<String, dynamic> json) {
    final rawBooking = json['bookingId'];
    PaymentBookingRef? bookingRef;
    String bookingIdStr = '';
    if (rawBooking is Map<String, dynamic>) {
      bookingRef = PaymentBookingRef.fromJson(rawBooking);
      bookingIdStr = bookingRef.id;
    } else if (rawBooking != null) {
      bookingIdStr = rawBooking.toString();
    }

    return RentalPaymentModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      tenantId: (json['tenantId'] ?? '').toString(),
      booking: bookingRef,
      bookingIdRaw: bookingIdStr,
      amount: (json['amount'] as num?)?.toDouble() ?? 0,
      currency: (json['currency'] ?? 'USD').toString(),
      paymentMethod: (json['paymentMethod'] ?? 'Cash').toString(),
      status: (json['status'] ?? 'Pending').toString(),
      transactionReference: (json['transactionReference'] ?? '').toString(),
      notes: (json['notes'] ?? '').toString(),
      paidAt: json['paidAt'] != null
          ? DateTime.tryParse(json['paidAt'].toString())
          : null,
      refundedAt: json['refundedAt'] != null
          ? DateTime.tryParse(json['refundedAt'].toString())
          : null,
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : null,
    );
  }
}

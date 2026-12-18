class ReviewCustomerRef {
  final String id;
  final String fullName;
  final String avatarUrl;

  const ReviewCustomerRef({
    required this.id,
    required this.fullName,
    this.avatarUrl = '',
  });

  factory ReviewCustomerRef.fromJson(Map<String, dynamic> json) {
    return ReviewCustomerRef(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      fullName: (json['fullName'] ?? 'Customer').toString(),
      avatarUrl: (json['avatarUrl'] ?? '').toString(),
    );
  }
}

class ReviewModel {
  final String id;
  final String tenantId;
  final String vehicleId;
  final String bookingId;
  final ReviewCustomerRef? customer;
  final String customerIdRaw;
  final int rating;
  final String comment;
  final String status;
  final DateTime? createdAt;

  const ReviewModel({
    required this.id,
    required this.tenantId,
    required this.vehicleId,
    required this.bookingId,
    this.customer,
    this.customerIdRaw = '',
    required this.rating,
    this.comment = '',
    this.status = 'Published',
    this.createdAt,
  });

  factory ReviewModel.fromJson(Map<String, dynamic> json) {
    final rawCustomer = json['customerId'];
    ReviewCustomerRef? customerRef;
    String customerIdStr = '';
    if (rawCustomer is Map<String, dynamic>) {
      customerRef = ReviewCustomerRef.fromJson(rawCustomer);
      customerIdStr = customerRef.id;
    } else if (rawCustomer != null) {
      customerIdStr = rawCustomer.toString();
    }

    final rawVehicle = json['vehicleId'];
    final vehicleIdStr = rawVehicle is Map<String, dynamic>
        ? (rawVehicle['_id'] ?? rawVehicle['id'] ?? '').toString()
        : (rawVehicle ?? '').toString();

    return ReviewModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      tenantId: (json['tenantId'] ?? '').toString(),
      vehicleId: vehicleIdStr,
      bookingId: (json['bookingId'] ?? '').toString(),
      customer: customerRef,
      customerIdRaw: customerIdStr,
      rating: (json['rating'] as num?)?.toInt() ?? 5,
      comment: (json['comment'] ?? '').toString(),
      status: (json['status'] ?? 'Published').toString(),
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : null,
    );
  }
}

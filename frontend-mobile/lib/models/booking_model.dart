import 'vehicle_model.dart';

class BookingVehicleRef {
  final String id;
  final String name;
  final String brand;
  final String model;
  final double dailyPrice;
  final List<VehicleImageModel> images;

  const BookingVehicleRef({
    required this.id,
    required this.name,
    this.brand = '',
    this.model = '',
    this.dailyPrice = 0,
    this.images = const [],
  });

  String? get primaryImageUrl => images.isNotEmpty ? images.first.url : null;

  factory BookingVehicleRef.fromJson(Map<String, dynamic> json) {
    final rawImages = json['images'];
    return BookingVehicleRef(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      brand: (json['brand'] ?? '').toString(),
      model: (json['model'] ?? '').toString(),
      dailyPrice: (json['dailyPrice'] as num?)?.toDouble() ?? 0,
      images: rawImages is List
          ? rawImages
              .whereType<Map<String, dynamic>>()
              .map(VehicleImageModel.fromJson)
              .toList()
          : const [],
    );
  }
}

class BookingModel {
  final String id;
  final String tenantId;
  final String bookingCode;
  final String customerId;
  final BookingVehicleRef? vehicle;
  final String vehicleIdRaw;
  final VehicleBranchRef? branch;
  final DateTime pickupDate;
  final DateTime returnDate;
  final int rentalDays;
  final double dailyRate;
  final double totalAmount;
  final String status;
  final String notes;
  final String rejectionReason;
  final String cancellationReason;
  final DateTime? createdAt;
  final DateTime? approvedAt;
  final DateTime? completedAt;
  final DateTime? cancelledAt;

  const BookingModel({
    required this.id,
    required this.tenantId,
    required this.bookingCode,
    required this.customerId,
    this.vehicle,
    this.vehicleIdRaw = '',
    this.branch,
    required this.pickupDate,
    required this.returnDate,
    required this.rentalDays,
    required this.dailyRate,
    required this.totalAmount,
    required this.status,
    this.notes = '',
    this.rejectionReason = '',
    this.cancellationReason = '',
    this.createdAt,
    this.approvedAt,
    this.completedAt,
    this.cancelledAt,
  });

  bool get canCancel => status == 'Pending' || status == 'Confirmed';
  bool get canReview => status == 'Completed';

  factory BookingModel.fromJson(Map<String, dynamic> json) {
    final rawVehicle = json['vehicleId'];
    BookingVehicleRef? vehicleRef;
    String vehicleIdStr = '';
    if (rawVehicle is Map<String, dynamic>) {
      vehicleRef = BookingVehicleRef.fromJson(rawVehicle);
      vehicleIdStr = vehicleRef.id;
    } else if (rawVehicle != null) {
      vehicleIdStr = rawVehicle.toString();
    }

    VehicleBranchRef? branchRef;
    if (json['branchId'] is Map<String, dynamic>) {
      branchRef =
          VehicleBranchRef.fromJson(json['branchId'] as Map<String, dynamic>);
    }

    final rawCustomer = json['customerId'];
    final customerStr = rawCustomer is Map<String, dynamic>
        ? (rawCustomer['_id'] ?? rawCustomer['id'] ?? '').toString()
        : (rawCustomer ?? '').toString();

    return BookingModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      tenantId: (json['tenantId'] ?? '').toString(),
      bookingCode: (json['bookingCode'] ?? '').toString(),
      customerId: customerStr,
      vehicle: vehicleRef,
      vehicleIdRaw: vehicleIdStr,
      branch: branchRef,
      pickupDate: DateTime.tryParse((json['pickupDate'] ?? '').toString()) ??
          DateTime.now(),
      returnDate: DateTime.tryParse((json['returnDate'] ?? '').toString()) ??
          DateTime.now(),
      rentalDays: (json['rentalDays'] as num?)?.toInt() ?? 1,
      dailyRate: (json['dailyRate'] as num?)?.toDouble() ?? 0,
      totalAmount: (json['totalAmount'] as num?)?.toDouble() ?? 0,
      status: (json['status'] ?? 'Pending').toString(),
      notes: (json['notes'] ?? '').toString(),
      rejectionReason: (json['rejectionReason'] ?? '').toString(),
      cancellationReason: (json['cancellationReason'] ?? '').toString(),
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : null,
      approvedAt: json['approvedAt'] != null
          ? DateTime.tryParse(json['approvedAt'].toString())
          : null,
      completedAt: json['completedAt'] != null
          ? DateTime.tryParse(json['completedAt'].toString())
          : null,
      cancelledAt: json['cancelledAt'] != null
          ? DateTime.tryParse(json['cancelledAt'].toString())
          : null,
    );
  }
}

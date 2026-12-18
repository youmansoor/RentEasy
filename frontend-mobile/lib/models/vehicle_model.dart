class VehicleImageModel {
  final String id;
  final String url;
  final String filename;

  const VehicleImageModel({
    required this.id,
    required this.url,
    this.filename = '',
  });

  factory VehicleImageModel.fromJson(Map<String, dynamic> json) {
    return VehicleImageModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      url: (json['url'] ?? '').toString(),
      filename: (json['filename'] ?? '').toString(),
    );
  }
}

class VehicleCategoryRef {
  final String id;
  final String name;
  final String slug;

  const VehicleCategoryRef({
    required this.id,
    required this.name,
    this.slug = '',
  });

  factory VehicleCategoryRef.fromJson(Map<String, dynamic> json) {
    return VehicleCategoryRef(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      slug: (json['slug'] ?? '').toString(),
    );
  }
}

class VehicleBranchRef {
  final String id;
  final String name;
  final String code;
  final String city;
  final String phone;

  const VehicleBranchRef({
    required this.id,
    required this.name,
    this.code = '',
    this.city = '',
    this.phone = '',
  });

  factory VehicleBranchRef.fromJson(Map<String, dynamic> json) {
    final addr = json['address'] as Map<String, dynamic>?;
    final contact = json['contact'] as Map<String, dynamic>?;
    return VehicleBranchRef(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      code: (json['code'] ?? '').toString(),
      city: (addr?['city'] ?? '').toString(),
      phone: (contact?['phone'] ?? '').toString(),
    );
  }
}

class VehicleModel {
  final String id;
  final String tenantId;
  final String name;
  final String brand;
  final String model;
  final int? year;
  final String description;
  final double dailyPrice;
  final String fuelType;
  final String transmission;
  final int seatingCapacity;
  final List<VehicleImageModel> images;
  final bool isAvailable;
  final bool isActive;
  final double averageRating;
  final int reviewCount;
  final VehicleCategoryRef? category;
  final VehicleBranchRef? branch;
  final DateTime? createdAt;

  const VehicleModel({
    required this.id,
    required this.tenantId,
    required this.name,
    required this.brand,
    required this.model,
    this.year,
    this.description = '',
    required this.dailyPrice,
    required this.fuelType,
    required this.transmission,
    required this.seatingCapacity,
    this.images = const [],
    this.isAvailable = true,
    this.isActive = true,
    this.averageRating = 0,
    this.reviewCount = 0,
    this.category,
    this.branch,
    this.createdAt,
  });

  String? get primaryImageUrl => images.isNotEmpty ? images.first.url : null;

  factory VehicleModel.fromJson(Map<String, dynamic> json) {
    final rawImages = json['images'];
    final parsedImages = rawImages is List
        ? rawImages
            .whereType<Map<String, dynamic>>()
            .map(VehicleImageModel.fromJson)
            .toList()
        : <VehicleImageModel>[];

    VehicleCategoryRef? categoryRef;
    if (json['categoryId'] is Map<String, dynamic>) {
      categoryRef = VehicleCategoryRef.fromJson(
          json['categoryId'] as Map<String, dynamic>);
    }

    VehicleBranchRef? branchRef;
    if (json['branchId'] is Map<String, dynamic>) {
      branchRef =
          VehicleBranchRef.fromJson(json['branchId'] as Map<String, dynamic>);
    }

    return VehicleModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      tenantId: (json['tenantId'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      brand: (json['brand'] ?? '').toString(),
      model: (json['model'] ?? '').toString(),
      year: (json['year'] as num?)?.toInt(),
      description: (json['description'] ?? '').toString(),
      dailyPrice: (json['dailyPrice'] as num?)?.toDouble() ?? 0,
      fuelType: (json['fuelType'] ?? 'Petrol').toString(),
      transmission: (json['transmission'] ?? 'Automatic').toString(),
      seatingCapacity: (json['seatingCapacity'] as num?)?.toInt() ?? 4,
      images: parsedImages,
      isAvailable: json['isAvailable'] ?? true,
      isActive: json['isActive'] ?? true,
      averageRating: (json['averageRating'] as num?)?.toDouble() ?? 0,
      reviewCount: (json['reviewCount'] as num?)?.toInt() ?? 0,
      category: categoryRef,
      branch: branchRef,
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : null,
    );
  }
}

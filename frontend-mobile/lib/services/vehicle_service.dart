import '../core/constants/api_constants.dart';
import '../core/network/api_client.dart';
import '../models/vehicle_model.dart';

class VehicleFilterParams {
  final String search;
  final String? categoryId;
  final String? branchId;
  final double? minPrice;
  final double? maxPrice;
  final String? fuelType;
  final String? transmission;
  final int? minSeats;
  final bool availableOnly;
  final String sortBy;
  final String sortOrder;
  final int page;
  final int limit;

  const VehicleFilterParams({
    this.search = '',
    this.categoryId,
    this.branchId,
    this.minPrice,
    this.maxPrice,
    this.fuelType,
    this.transmission,
    this.minSeats,
    this.availableOnly = false,
    this.sortBy = 'createdAt',
    this.sortOrder = 'desc',
    this.page = 1,
    this.limit = 12,
  });

  Map<String, dynamic> toQueryParameters() {
    return {
      if (search.trim().isNotEmpty) 'search': search.trim(),
      if (categoryId != null && categoryId!.isNotEmpty)
        'categoryId': categoryId,
      if (branchId != null && branchId!.isNotEmpty) 'branchId': branchId,
      if (minPrice != null) 'minPrice': minPrice,
      if (maxPrice != null) 'maxPrice': maxPrice,
      if (fuelType != null && fuelType!.isNotEmpty) 'fuelType': fuelType,
      if (transmission != null && transmission!.isNotEmpty)
        'transmission': transmission,
      if (minSeats != null) 'minSeats': minSeats,
      if (availableOnly) 'availableOnly': 'true',
      'sortBy': sortBy,
      'sortOrder': sortOrder,
      'page': page,
      'limit': limit,
    };
  }

  VehicleFilterParams copyWith({
    String? search,
    String? categoryId,
    bool clearCategory = false,
    String? branchId,
    bool clearBranch = false,
    double? minPrice,
    bool clearMinPrice = false,
    double? maxPrice,
    bool clearMaxPrice = false,
    String? fuelType,
    bool clearFuelType = false,
    String? transmission,
    bool clearTransmission = false,
    int? minSeats,
    bool clearMinSeats = false,
    bool? availableOnly,
    String? sortBy,
    String? sortOrder,
    int? page,
    int? limit,
  }) {
    return VehicleFilterParams(
      search: search ?? this.search,
      categoryId: clearCategory ? null : (categoryId ?? this.categoryId),
      branchId: clearBranch ? null : (branchId ?? this.branchId),
      minPrice: clearMinPrice ? null : (minPrice ?? this.minPrice),
      maxPrice: clearMaxPrice ? null : (maxPrice ?? this.maxPrice),
      fuelType: clearFuelType ? null : (fuelType ?? this.fuelType),
      transmission:
          clearTransmission ? null : (transmission ?? this.transmission),
      minSeats: clearMinSeats ? null : (minSeats ?? this.minSeats),
      availableOnly: availableOnly ?? this.availableOnly,
      sortBy: sortBy ?? this.sortBy,
      sortOrder: sortOrder ?? this.sortOrder,
      page: page ?? this.page,
      limit: limit ?? this.limit,
    );
  }
}

class VehicleService {
  final ApiClient _client;

  VehicleService(this._client);

  Future<({List<VehicleModel> vehicles, PaginationMeta? meta})> listVehicles(
    String tenantSlug, {
    VehicleFilterParams params = const VehicleFilterParams(),
  }) async {
    final res = await _client.get(
      ApiConstants.vehicles(tenantSlug),
      queryParameters: params.toQueryParameters(),
    );
    final raw = res.data['vehicles'];
    final vehicles = raw is List
        ? raw
            .whereType<Map<String, dynamic>>()
            .map(VehicleModel.fromJson)
            .toList()
        : <VehicleModel>[];
    return (vehicles: vehicles, meta: res.meta);
  }

  Future<VehicleModel> getVehicleDetails(
    String tenantSlug,
    String vehicleId,
  ) async {
    final res =
        await _client.get(ApiConstants.vehicleDetails(tenantSlug, vehicleId));
    return VehicleModel.fromJson(
        res.data['vehicle'] as Map<String, dynamic>? ?? {});
  }
}

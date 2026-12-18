import 'package:flutter/foundation.dart';
import '../core/errors/api_exception.dart';
import '../core/network/api_client.dart';
import '../models/branch_model.dart';
import '../models/category_model.dart';
import '../models/vehicle_model.dart';
import '../services/branch_service.dart';
import '../services/category_service.dart';
import '../services/vehicle_service.dart';

class VehicleProvider extends ChangeNotifier {
  final VehicleService _vehicleService;
  final CategoryService _categoryService;
  final BranchService _branchService;

  String? _loadedTenantSlug;
  List<VehicleModel> _vehicles = [];
  List<CategoryModel> _categories = [];
  List<BranchModel> _branches = [];
  PaginationMeta? _meta;
  VehicleFilterParams _filters = const VehicleFilterParams();

  bool _isLoading = false;
  bool _isLoadingMore = false;
  String? _error;

  VehicleProvider({
    required VehicleService vehicleService,
    required CategoryService categoryService,
    required BranchService branchService,
  })  : _vehicleService = vehicleService,
        _categoryService = categoryService,
        _branchService = branchService;

  List<VehicleModel> get vehicles => List.unmodifiable(_vehicles);
  List<CategoryModel> get categories => List.unmodifiable(_categories);
  List<BranchModel> get branches => List.unmodifiable(_branches);
  PaginationMeta? get meta => _meta;
  VehicleFilterParams get filters => _filters;
  bool get isLoading => _isLoading;
  bool get isLoadingMore => _isLoadingMore;
  bool get hasMore => _meta?.hasNextPage ?? false;
  String? get error => _error;
  String? get loadedTenantSlug => _loadedTenantSlug;

  void clearTenantData() {
    _loadedTenantSlug = null;
    _vehicles = [];
    _categories = [];
    _branches = [];
    _meta = null;
    _filters = const VehicleFilterParams();
    _error = null;
    notifyListeners();
  }

  Future<void> initializeForTenant(String tenantSlug) async {
    final normalized = tenantSlug.trim().toLowerCase();
    if (_loadedTenantSlug != normalized) {
      clearTenantData();
      _loadedTenantSlug = normalized;
    }

    await Future.wait([
      loadCategoriesAndBranches(normalized),
      loadVehicles(normalized, refresh: true),
    ]);
  }

  Future<void> loadCategoriesAndBranches(String tenantSlug) async {
    try {
      final results = await Future.wait([
        _categoryService.listCategories(tenantSlug),
        _branchService.listActiveBranches(tenantSlug),
      ]);
      if (_loadedTenantSlug == tenantSlug.trim().toLowerCase()) {
        _categories = results[0] as List<CategoryModel>;
        _branches = results[1] as List<BranchModel>;
        notifyListeners();
      }
    } catch (_) {
      // Categories/branches are auxiliary; vehicle list error handling covers primary failure
    }
  }

  Future<void> loadVehicles(
    String tenantSlug, {
    bool refresh = false,
    VehicleFilterParams? newFilters,
  }) async {
    final normalized = tenantSlug.trim().toLowerCase();
    if (_loadedTenantSlug != normalized) {
      clearTenantData();
      _loadedTenantSlug = normalized;
    }

    if (newFilters != null) {
      _filters = newFilters.copyWith(page: 1);
    } else if (refresh) {
      _filters = _filters.copyWith(page: 1);
    }

    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result =
          await _vehicleService.listVehicles(normalized, params: _filters);
      if (_loadedTenantSlug != normalized) return;
      _vehicles = result.vehicles;
      _meta = result.meta;
      _isLoading = false;
      notifyListeners();
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
    } catch (_) {
      _error = 'Failed to load vehicles.';
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> loadMore(String tenantSlug) async {
    if (_isLoadingMore || _isLoading || !hasMore) return;
    final normalized = tenantSlug.trim().toLowerCase();
    if (_loadedTenantSlug != normalized) return;

    _isLoadingMore = true;
    notifyListeners();

    final nextPage = (_meta?.page ?? 1) + 1;
    final nextFilters = _filters.copyWith(page: nextPage);

    try {
      final result =
          await _vehicleService.listVehicles(normalized, params: nextFilters);
      if (_loadedTenantSlug != normalized) return;
      _filters = nextFilters;
      _vehicles = [..._vehicles, ...result.vehicles];
      _meta = result.meta;
    } on ApiException catch (e) {
      _error = e.message;
    } catch (_) {
      _error = 'Failed to load more vehicles.';
    } finally {
      _isLoadingMore = false;
      notifyListeners();
    }
  }

  Future<VehicleModel?> fetchVehicleDetails(
    String tenantSlug,
    String vehicleId,
  ) async {
    try {
      return await _vehicleService.getVehicleDetails(tenantSlug, vehicleId);
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
      return null;
    } catch (_) {
      _error = 'Unable to load vehicle details.';
      notifyListeners();
      return null;
    }
  }
}

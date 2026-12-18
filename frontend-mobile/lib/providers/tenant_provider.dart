import 'package:flutter/foundation.dart';
import '../core/errors/api_exception.dart';
import '../core/network/api_client.dart';
import '../core/storage/preferences_service.dart';
import '../models/tenant_model.dart';
import '../services/tenant_service.dart';

class TenantProvider extends ChangeNotifier {
  final TenantService _tenantService;
  final PreferencesService _preferences;
  final ApiClient _apiClient;

  TenantModel? _activeTenant;
  TenantSettingsModel _settings = const TenantSettingsModel();
  List<TenantModel> _recentTenants = [];
  bool _isLoading = false;
  String? _error;

  TenantProvider({
    required TenantService tenantService,
    required PreferencesService preferences,
    required ApiClient apiClient,
  })  : _tenantService = tenantService,
        _preferences = preferences,
        _apiClient = apiClient;

  TenantModel? get activeTenant => _activeTenant;
  TenantSettingsModel get settings => _settings;
  List<TenantModel> get recentTenants => List.unmodifiable(_recentTenants);
  bool get hasActiveTenant => _activeTenant != null;
  String? get activeSlug => _activeTenant?.slug;
  bool get isLoading => _isLoading;
  String? get error => _error;

  Future<void> restoreSavedTenant() async {
    await loadRecentTenants();
    final savedSlug = await _preferences.getActiveTenantSlug();
    if (savedSlug == null || savedSlug.isEmpty) return;

    // Load cached public details first for fast UI, then verify live with backend
    final cached = await _preferences.getCachedTenantPublicData(savedSlug);
    if (cached != null) {
      final parsed = TenantPublicPayload.fromJson(cached);
      _activeTenant = parsed.tenant;
      _settings = parsed.settings;
      _apiClient.setActiveTenantSlug(parsed.tenant.slug);
      notifyListeners();
    }

    await selectTenantBySlug(savedSlug, silent: true);
  }

  Future<void> loadRecentTenants() async {
    final raw = await _preferences.getRecentTenants();
    _recentTenants = raw.map(TenantModel.fromJson).toList();
    notifyListeners();
  }

  Future<TenantPublicPayload?> lookupTenantBySlug(String slug) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final payload =
          await _tenantService.getPublicTenant(slug.trim().toLowerCase());
      _isLoading = false;
      notifyListeners();
      return payload;
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return null;
    } catch (_) {
      _error = 'Unable to resolve rental business.';
      _isLoading = false;
      notifyListeners();
      return null;
    }
  }

  Future<bool> selectTenantBySlug(String slug, {bool silent = false}) async {
    final normalized = slug.trim().toLowerCase();
    if (normalized.isEmpty) return false;

    if (!silent) {
      _isLoading = true;
      _error = null;
      notifyListeners();
    }

    try {
      final previousSlug = _activeTenant?.slug;
      final payload = await _tenantService.getPublicTenant(normalized);

      if (previousSlug != null && previousSlug != payload.tenant.slug) {
        await _preferences.clearTenantCache(previousSlug);
      }

      _activeTenant = payload.tenant;
      _settings = payload.settings;
      _apiClient.setActiveTenantSlug(payload.tenant.slug);

      await _preferences.setActiveTenantSlug(payload.tenant.slug);
      await _preferences.saveRecentTenant(payload.tenant.toJson());
      await _preferences.cacheTenantPublicData(
        payload.tenant.slug,
        payload.toJson(),
      );
      await loadRecentTenants();

      _isLoading = false;
      _error = null;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      if (e.isTenantNotActive || e.isNotFound) {
        // Clear invalid or suspended saved tenant
        if (_activeTenant?.slug == normalized) {
          await clearActiveTenant();
        }
      }
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (_) {
      _error = 'Failed to load rental business details.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> joinActiveTenant() async {
    final slug = _activeTenant?.slug;
    if (slug == null) return false;

    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _tenantService.joinTenant(slug);
      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (_) {
      _error = 'Unable to join this rental business.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> clearActiveTenant() async {
    final currentSlug = _activeTenant?.slug;
    if (currentSlug != null) {
      await _preferences.clearTenantCache(currentSlug);
    }
    _activeTenant = null;
    _settings = const TenantSettingsModel();
    _apiClient.setActiveTenantSlug(null);
    await _preferences.setActiveTenantSlug(null);
    notifyListeners();
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}

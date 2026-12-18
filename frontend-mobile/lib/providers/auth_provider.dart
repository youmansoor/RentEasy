import 'package:flutter/foundation.dart';
import '../core/errors/api_exception.dart';
import '../core/storage/preferences_service.dart';
import '../core/storage/secure_storage_service.dart';
import '../models/user_model.dart';
import '../services/auth_service.dart';

class AuthProvider extends ChangeNotifier {
  final AuthService _authService;
  final SecureStorageService _secureStorage;
  final PreferencesService _preferences;

  UserModel? _user;
  List<TenantMembershipModel> _memberships = [];
  bool _isLoading = false;
  bool _isInitialized = false;
  String? _error;

  AuthProvider({
    required AuthService authService,
    required SecureStorageService secureStorage,
    required PreferencesService preferences,
  })  : _authService = authService,
        _secureStorage = secureStorage,
        _preferences = preferences;

  UserModel? get user => _user;
  List<TenantMembershipModel> get memberships =>
      List.unmodifiable(_memberships);
  bool get isAuthenticated => _user != null;
  bool get isLoading => _isLoading;
  bool get isInitialized => _isInitialized;
  String? get error => _error;

  List<TenantMembershipModel> get activeTenantMemberships =>
      _memberships.where((m) => m.isActive && m.isTenantActive).toList();

  bool hasMembershipFor(String tenantSlug) {
    final normalized = tenantSlug.trim().toLowerCase();
    return _memberships.any(
      (m) =>
          m.isActive &&
          m.tenant != null &&
          m.tenant!.slug.toLowerCase() == normalized,
    );
  }

  TenantMembershipModel? membershipFor(String tenantSlug) {
    final normalized = tenantSlug.trim().toLowerCase();
    for (final m in _memberships) {
      if (m.tenant != null && m.tenant!.slug.toLowerCase() == normalized) {
        return m;
      }
    }
    return null;
  }

  Future<void> restoreSession() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final token = await _secureStorage.getToken();
      if (token != null && token.isNotEmpty) {
        final result = await _authService.getMe();
        _user = result.user;
        _memberships = result.memberships;
      }
    } on ApiException catch (e) {
      if (e.isUnauthorized) {
        await _secureStorage.deleteToken();
        _user = null;
        _memberships = [];
      } else {
        _error = e.message;
      }
    } catch (_) {
      // Keep app usable even if offline during startup
    } finally {
      _isLoading = false;
      _isInitialized = true;
      notifyListeners();
    }
  }

  Future<bool> login({
    required String email,
    required String password,
  }) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _authService.login(email: email, password: password);
      await _secureStorage.saveToken(result.token);
      _user = result.user;
      _memberships = result.memberships;
      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _error = 'Unable to sign in. Please try again.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> register({
    required String fullName,
    required String email,
    required String password,
    String phone = '',
    String? tenantSlug,
  }) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _authService.register(
        fullName: fullName,
        email: email,
        password: password,
        phone: phone,
        tenantSlug: tenantSlug,
      );
      await _secureStorage.saveToken(result.token);
      _user = result.user;
      _memberships = result.memberships;
      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _error = 'Unable to register. Please try again.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> refreshProfileAndMemberships() async {
    try {
      final result = await _authService.getMe();
      _user = result.user;
      _memberships = result.memberships;
      notifyListeners();
    } catch (_) {}
  }

  Future<bool> updateProfile({
    String? fullName,
    String? phone,
    String? avatarUrl,
  }) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final updated = await _authService.updateProfile(
        fullName: fullName,
        phone: phone,
        avatarUrl: avatarUrl,
      );
      _user = updated;
      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (_) {
      _error = 'Failed to update profile.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      await _authService.changePassword(
        currentPassword: currentPassword,
        newPassword: newPassword,
      );
      _isLoading = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (_) {
      _error = 'Failed to change password.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    await _secureStorage.deleteToken();
    await _preferences.clearAllTenantSessionData();
    _user = null;
    _memberships = [];
    _error = null;
    notifyListeners();
  }

  Future<void> handleUnauthorized() async {
    if (_user == null) return;
    await logout();
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}

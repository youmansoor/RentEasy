import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../constants/storage_keys.dart';

class PreferencesService {
  SharedPreferences? _prefs;

  Future<SharedPreferences> _instance() async {
    _prefs ??= await SharedPreferences.getInstance();
    return _prefs!;
  }

  Future<bool> isOnboardingCompleted() async {
    final prefs = await _instance();
    return prefs.getBool(StorageKeys.onboardingCompleted) ?? false;
  }

  Future<void> setOnboardingCompleted(bool value) async {
    final prefs = await _instance();
    await prefs.setBool(StorageKeys.onboardingCompleted, value);
  }

  Future<String?> getActiveTenantSlug() async {
    final prefs = await _instance();
    return prefs.getString(StorageKeys.activeTenantSlug);
  }

  Future<void> setActiveTenantSlug(String? slug) async {
    final prefs = await _instance();
    if (slug == null || slug.isEmpty) {
      await prefs.remove(StorageKeys.activeTenantSlug);
    } else {
      await prefs.setString(StorageKeys.activeTenantSlug, slug.toLowerCase());
    }
  }

  Future<String?> getCustomApiBaseUrl() async {
    final prefs = await _instance();
    return prefs.getString(StorageKeys.customApiBaseUrl);
  }

  Future<void> setCustomApiBaseUrl(String? url) async {
    final prefs = await _instance();
    if (url == null || url.trim().isEmpty) {
      await prefs.remove(StorageKeys.customApiBaseUrl);
    } else {
      await prefs.setString(StorageKeys.customApiBaseUrl, url.trim());
    }
  }

  Future<List<Map<String, dynamic>>> getRecentTenants() async {
    final prefs = await _instance();
    final raw = prefs.getString(StorageKeys.recentTenants);
    if (raw == null || raw.isEmpty) return [];
    try {
      final decoded = jsonDecode(raw);
      if (decoded is List) {
        return decoded.whereType<Map<String, dynamic>>().toList();
      }
      return [];
    } catch (_) {
      return [];
    }
  }

  Future<void> saveRecentTenant(Map<String, dynamic> tenantSummary) async {
    final prefs = await _instance();
    final current = await getRecentTenants();
    final slug = (tenantSummary['slug'] ?? '').toString().toLowerCase();
    if (slug.isEmpty) return;

    current.removeWhere(
      (item) => (item['slug'] ?? '').toString().toLowerCase() == slug,
    );
    current.insert(0, tenantSummary);
    if (current.length > 10) {
      current.removeRange(10, current.length);
    }
    await prefs.setString(StorageKeys.recentTenants, jsonEncode(current));
  }

  Future<void> cacheTenantPublicData(
      String slug, Map<String, dynamic> data) async {
    final prefs = await _instance();
    await prefs.setString(
      '${StorageKeys.cachedTenantPrefix}${slug.toLowerCase()}',
      jsonEncode(data),
    );
  }

  Future<Map<String, dynamic>?> getCachedTenantPublicData(String slug) async {
    final prefs = await _instance();
    final raw = prefs
        .getString('${StorageKeys.cachedTenantPrefix}${slug.toLowerCase()}');
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw);
      return decoded is Map<String, dynamic> ? decoded : null;
    } catch (_) {
      return null;
    }
  }

  Future<void> clearTenantCache(String slug) async {
    final prefs = await _instance();
    final normalized = slug.toLowerCase();
    await prefs.remove('${StorageKeys.cachedTenantPrefix}$normalized');
    await prefs.remove('${StorageKeys.cachedCategoriesPrefix}$normalized');
  }

  Future<void> clearAllTenantSessionData() async {
    final prefs = await _instance();
    await prefs.remove(StorageKeys.activeTenantSlug);
    final keys = prefs.getKeys();
    for (final key in keys) {
      if (key.startsWith(StorageKeys.cachedTenantPrefix) ||
          key.startsWith(StorageKeys.cachedCategoriesPrefix)) {
        await prefs.remove(key);
      }
    }
  }
}


import 'package:flutter/foundation.dart';

enum Environment { dev, staging, prod }

class AppConfig {
  static Environment environment = Environment.dev;

  // Production or staging URL can be supplied at build time.
  static const String _buildApiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: '',
  );

  // Local development endpoints.
  static String get defaultBaseUrl {
    if (kIsWeb) {
      return 'http://localhost:5000/api/v1';
    }

    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return 'http://10.0.2.2:5000/api/v1';

      case TargetPlatform.iOS:
      case TargetPlatform.macOS:
      case TargetPlatform.windows:
      case TargetPlatform.linux:
        return 'http://localhost:5000/api/v1';

      default:
        return 'http://localhost:5000/api/v1';
    }
  }

  static String _customBaseUrl = '';

  static String _normalizeUrl(String url) {
    return url.trim().replaceAll(RegExp(r'/+$'), '');
  }

  static String get apiBaseUrl {
    if (_customBaseUrl.isNotEmpty) {
      return _normalizeUrl(_customBaseUrl);
    }

    if (_buildApiBaseUrl.isNotEmpty) {
      return _normalizeUrl(_buildApiBaseUrl);
    }

    return _normalizeUrl(defaultBaseUrl);
  }

  static void setCustomBaseUrl(String url) {
    _customBaseUrl = _normalizeUrl(url);
  }

  static String get hostServerUrl {
    final uri = Uri.parse(apiBaseUrl);

    return '${uri.scheme}://${uri.host}'
        '${uri.hasPort ? ':${uri.port}' : ''}';
  }

  static String resolveAssetUrl(String? path) {
    if (path == null || path.isEmpty) return '';

    if (path.startsWith('http://') ||
        path.startsWith('https://')) {
      return path;
    }

    final cleanPath = path.startsWith('/') ? path : '/$path';

    return '$hostServerUrl$cleanPath';
  }

  static const String appName = 'RentEasy';
  static const int connectTimeoutMs = 20000;
  static const int receiveTimeoutMs = 30000;
}

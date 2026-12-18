import 'package:flutter/foundation.dart';

enum Environment { dev, staging, prod }

class AppConfig {
  static Environment environment = Environment.dev;

  // Default development endpoints:
  //  Android Emulator  → 10.0.2.2:5000  (routes to host loopback)
  //  iOS Simulator     → localhost:5000
  //  Web (Chrome)      → localhost:5000
  //  Windows / Linux / macOS desktop → localhost:5000
  //
  // On physical devices point to your machine's LAN IP instead, e.g.:
  //   AppConfig.setCustomBaseUrl('http://192.168.1.x:5000/api/v1');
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

  static String get apiBaseUrl {
    if (_customBaseUrl.isNotEmpty) return _customBaseUrl;
    return defaultBaseUrl;
  }

  static void setCustomBaseUrl(String url) {
    _customBaseUrl = url.trim();
  }

  static String get hostServerUrl {
    final uri = Uri.parse(apiBaseUrl);
    return '${uri.scheme}://${uri.host}${uri.hasPort ? ':${uri.port}' : ''}';
  }

  static String resolveAssetUrl(String? path) {
    if (path == null || path.isEmpty) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    final cleanPath = path.startsWith('/') ? path : '/$path';
    return '$hostServerUrl$cleanPath';
  }

  static const String appName = 'RentEasy';
  static const int connectTimeoutMs = 15000;
  static const int receiveTimeoutMs = 15000;
}

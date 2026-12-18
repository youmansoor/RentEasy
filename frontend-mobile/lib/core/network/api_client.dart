import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import '../config/app_config.dart';
import '../errors/api_exception.dart';
import '../storage/secure_storage_service.dart';

class ApiResponseEnvelope<T> {
  final bool success;
  final String message;
  final T data;
  final PaginationMeta? meta;

  const ApiResponseEnvelope({
    required this.success,
    required this.message,
    required this.data,
    this.meta,
  });
}

class PaginationMeta {
  final int page;
  final int limit;
  final int total;
  final int totalPages;

  const PaginationMeta({
    required this.page,
    required this.limit,
    required this.total,
    required this.totalPages,
  });

  bool get hasNextPage => page < totalPages;

  factory PaginationMeta.fromJson(Map<String, dynamic> json) {
    return PaginationMeta(
      page: (json['page'] as num?)?.toInt() ?? 1,
      limit: (json['limit'] as num?)?.toInt() ?? 20,
      total: (json['total'] as num?)?.toInt() ?? 0,
      totalPages: (json['totalPages'] as num?)?.toInt() ?? 1,
    );
  }
}

class ApiClient {
  late final Dio _dio;
  final SecureStorageService _secureStorage;
  String? _activeTenantSlug;
  VoidCallback? _onUnauthorized;

  ApiClient({
    required SecureStorageService secureStorage,
    VoidCallback? onUnauthorized,
    Dio? dio,
  })  : _secureStorage = secureStorage,
        _onUnauthorized = onUnauthorized {
    _dio = dio ??
        Dio(
          BaseOptions(
            baseUrl: AppConfig.apiBaseUrl,
            connectTimeout:
                const Duration(milliseconds: AppConfig.connectTimeoutMs),
            receiveTimeout:
                const Duration(milliseconds: AppConfig.receiveTimeoutMs),
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
            },
          ),
        );

    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          options.baseUrl = AppConfig.apiBaseUrl;
          final token = await _secureStorage.getToken();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          if (_activeTenantSlug != null &&
              _activeTenantSlug!.isNotEmpty &&
              !options.headers.containsKey('X-Tenant-Slug')) {
            options.headers['X-Tenant-Slug'] = _activeTenantSlug;
          }
          handler.next(options);
        },
        onError: (error, handler) {
          if (error.response?.statusCode == 401) {
            final path = error.requestOptions.path;
            // Do not trigger global session expiration on login/register/change-password failures
            if (!path.contains('/auth/login') &&
                !path.contains('/auth/register') &&
                !path.contains('/auth/change-password')) {
              _onUnauthorized?.call();
            }
          }
          handler.next(error);
        },
      ),
    );
  }

  void setActiveTenantSlug(String? slug) {
    _activeTenantSlug = slug?.trim().toLowerCase();
  }

  void setOnUnauthorized(VoidCallback? callback) {
    _onUnauthorized = callback;
  }

  void refreshBaseUrl() {
    _dio.options.baseUrl = AppConfig.apiBaseUrl;
  }

  Future<ApiResponseEnvelope<Map<String, dynamic>>> get(
    String path, {
    Map<String, dynamic>? queryParameters,
    Map<String, dynamic>? headers,
  }) async {
    try {
      final response = await _dio.get(
        path,
        queryParameters: queryParameters,
        options: headers != null ? Options(headers: headers) : null,
      );
      return _unwrap(response);
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<ApiResponseEnvelope<Map<String, dynamic>>> post(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Map<String, dynamic>? headers,
  }) async {
    try {
      final response = await _dio.post(
        path,
        data: data,
        queryParameters: queryParameters,
        options: headers != null ? Options(headers: headers) : null,
      );
      return _unwrap(response);
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<ApiResponseEnvelope<Map<String, dynamic>>> patch(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Map<String, dynamic>? headers,
  }) async {
    try {
      final response = await _dio.patch(
        path,
        data: data,
        queryParameters: queryParameters,
        options: headers != null ? Options(headers: headers) : null,
      );
      return _unwrap(response);
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  Future<ApiResponseEnvelope<Map<String, dynamic>>> delete(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Map<String, dynamic>? headers,
  }) async {
    try {
      final response = await _dio.delete(
        path,
        data: data,
        queryParameters: queryParameters,
        options: headers != null ? Options(headers: headers) : null,
      );
      return _unwrap(response);
    } on DioException catch (e) {
      throw ApiException.fromDioException(e);
    }
  }

  ApiResponseEnvelope<Map<String, dynamic>> _unwrap(Response response) {
    final body = response.data;
    if (body is Map<String, dynamic>) {
      final data = body['data'];
      final meta = body['meta'];
      return ApiResponseEnvelope<Map<String, dynamic>>(
        success: body['success'] == true,
        message: (body['message'] ?? '').toString(),
        data: data is Map<String, dynamic> ? data : <String, dynamic>{},
        meta: meta is Map<String, dynamic>
            ? PaginationMeta.fromJson(meta)
            : null,
      );
    }
    return const ApiResponseEnvelope<Map<String, dynamic>>(
      success: true,
      message: '',
      data: <String, dynamic>{},
    );
  }
}

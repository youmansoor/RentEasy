import 'package:dio/dio.dart';

class ApiException implements Exception {
  final String message;
  final String code;
  final int? statusCode;
  final List<dynamic> details;

  const ApiException({
    required this.message,
    this.code = 'UNKNOWN_ERROR',
    this.statusCode,
    this.details = const [],
  });

  bool get isUnauthorized => statusCode == 401;
  bool get isForbidden => statusCode == 403;
  bool get isNotFound => statusCode == 404;
  bool get isConflict => statusCode == 409;
  bool get isTenantNotActive => code == 'TENANT_NOT_ACTIVE';
  bool get isMembershipRequired => code == 'TENANT_MEMBERSHIP_REQUIRED';

  factory ApiException.fromDioException(DioException error) {
    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout ||
        error.type == DioExceptionType.sendTimeout) {
      return const ApiException(
        message: 'Connection timed out. Please check your network and try again.',
        code: 'TIMEOUT',
      );
    }

    if (error.type == DioExceptionType.connectionError) {
      return const ApiException(
        message:
            'Unable to connect to the RentEasy server. Check your internet connection or API server URL.',
        code: 'CONNECTION_ERROR',
      );
    }

    final response = error.response;
    if (response != null) {
      final statusCode = response.statusCode;
      final data = response.data;
      if (data is Map<String, dynamic>) {
        final err = data['error'];
        if (err is Map<String, dynamic>) {
          return ApiException(
            message: (err['message'] ?? 'Request failed').toString(),
            code: (err['code'] ?? 'API_ERROR').toString(),
            statusCode: statusCode,
            details: err['details'] is List ? err['details'] as List : const [],
          );
        }
        if (data['message'] != null) {
          return ApiException(
            message: data['message'].toString(),
            code: 'API_ERROR',
            statusCode: statusCode,
          );
        }
      }
      return ApiException(
        message: 'Server returned status $statusCode',
        code: 'HTTP_$statusCode',
        statusCode: statusCode,
      );
    }

    return ApiException(
      message: error.message ?? 'An unexpected network error occurred.',
      code: 'NETWORK_ERROR',
    );
  }

  @override
  String toString() => message;
}

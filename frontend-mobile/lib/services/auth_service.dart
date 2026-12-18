import '../core/constants/api_constants.dart';
import '../core/network/api_client.dart';
import '../models/user_model.dart';

class AuthResult {
  final String token;
  final UserModel user;
  final List<TenantMembershipModel> memberships;

  const AuthResult({
    required this.token,
    required this.user,
    required this.memberships,
  });
}

class AuthService {
  final ApiClient _client;

  AuthService(this._client);

  Future<AuthResult> register({
    required String fullName,
    required String email,
    required String password,
    String phone = '',
    String? tenantSlug,
  }) async {
    final payload = <String, dynamic>{
      'fullName': fullName.trim(),
      'email': email.trim().toLowerCase(),
      'password': password,
      if (phone.trim().isNotEmpty) 'phone': phone.trim(),
      if (tenantSlug != null && tenantSlug.trim().isNotEmpty)
        'tenantSlug': tenantSlug.trim().toLowerCase(),
    };

    final res = await _client.post(ApiConstants.register, data: payload);
    return _parseAuthResult(res.data);
  }

  Future<AuthResult> login({
    required String email,
    required String password,
  }) async {
    final res = await _client.post(
      ApiConstants.login,
      data: {
        'email': email.trim().toLowerCase(),
        'password': password,
      },
    );
    return _parseAuthResult(res.data);
  }

  Future<({UserModel user, List<TenantMembershipModel> memberships})>
      getMe() async {
    final res = await _client.get(ApiConstants.me);
    final user =
        UserModel.fromJson(res.data['user'] as Map<String, dynamic>? ?? {});
    final rawMemberships = res.data['memberships'];
    final memberships = rawMemberships is List
        ? rawMemberships
            .whereType<Map<String, dynamic>>()
            .map(TenantMembershipModel.fromJson)
            .toList()
        : <TenantMembershipModel>[];
    return (user: user, memberships: memberships);
  }

  Future<UserModel> updateProfile({
    String? fullName,
    String? phone,
    String? avatarUrl,
  }) async {
    final payload = <String, dynamic>{
      if (fullName != null) 'fullName': fullName.trim(),
      if (phone != null) 'phone': phone.trim(),
      if (avatarUrl != null) 'avatarUrl': avatarUrl.trim(),
    };
    final res = await _client.patch(ApiConstants.me, data: payload);
    return UserModel.fromJson(res.data['user'] as Map<String, dynamic>? ?? {});
  }

  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    await _client.post(
      ApiConstants.changePassword,
      data: {
        'currentPassword': currentPassword,
        'newPassword': newPassword,
      },
    );
  }

  AuthResult _parseAuthResult(Map<String, dynamic> data) {
    final token = (data['token'] ?? '').toString();
    final user =
        UserModel.fromJson(data['user'] as Map<String, dynamic>? ?? {});
    final rawMemberships = data['memberships'];
    final memberships = rawMemberships is List
        ? rawMemberships
            .whereType<Map<String, dynamic>>()
            .map(TenantMembershipModel.fromJson)
            .toList()
        : <TenantMembershipModel>[];
    return AuthResult(token: token, user: user, memberships: memberships);
  }
}

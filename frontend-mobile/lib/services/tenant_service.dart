import '../core/constants/api_constants.dart';
import '../core/network/api_client.dart';
import '../models/tenant_model.dart';
import '../models/user_model.dart';

class TenantService {
  final ApiClient _client;

  TenantService(this._client);

  Future<TenantPublicPayload> getPublicTenant(String tenantSlug) async {
    final res = await _client.get(ApiConstants.tenantPublic(tenantSlug));
    return TenantPublicPayload.fromJson(res.data);
  }

  Future<TenantMembershipModel> joinTenant(String tenantSlug) async {
    final res = await _client.post(ApiConstants.tenantJoin(tenantSlug));
    final membershipMap = res.data['membership'] as Map<String, dynamic>? ?? {};
    return TenantMembershipModel.fromJson(membershipMap);
  }
}

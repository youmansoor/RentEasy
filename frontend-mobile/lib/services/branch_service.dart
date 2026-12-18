import '../core/constants/api_constants.dart';
import '../core/network/api_client.dart';
import '../models/branch_model.dart';

class BranchService {
  final ApiClient _client;

  BranchService(this._client);

  Future<List<BranchModel>> listActiveBranches(String tenantSlug) async {
    final res = await _client.get(
      ApiConstants.branches(tenantSlug),
      queryParameters: {'status': 'Active'},
    );
    final raw = res.data['branches'];
    if (raw is List) {
      return raw
          .whereType<Map<String, dynamic>>()
          .map(BranchModel.fromJson)
          .toList();
    }
    return [];
  }
}

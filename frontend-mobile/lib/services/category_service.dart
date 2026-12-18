import '../core/constants/api_constants.dart';
import '../core/network/api_client.dart';
import '../models/category_model.dart';

class CategoryService {
  final ApiClient _client;

  CategoryService(this._client);

  Future<List<CategoryModel>> listCategories(String tenantSlug) async {
    final res = await _client.get(ApiConstants.categories(tenantSlug));
    final raw = res.data['categories'];
    if (raw is List) {
      return raw
          .whereType<Map<String, dynamic>>()
          .map(CategoryModel.fromJson)
          .toList();
    }
    return [];
  }
}

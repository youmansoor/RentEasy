import '../core/constants/api_constants.dart';
import '../core/network/api_client.dart';
import '../models/review_model.dart';

class ReviewService {
  final ApiClient _client;

  ReviewService(this._client);

  Future<({List<ReviewModel> reviews, PaginationMeta? meta})> listVehicleReviews(
    String tenantSlug,
    String vehicleId, {
    int page = 1,
    int limit = 20,
  }) async {
    final res = await _client.get(
      ApiConstants.vehicleReviews(tenantSlug, vehicleId),
      queryParameters: {'page': page, 'limit': limit},
    );
    final raw = res.data['reviews'];
    final reviews = raw is List
        ? raw
            .whereType<Map<String, dynamic>>()
            .map(ReviewModel.fromJson)
            .toList()
        : <ReviewModel>[];
    return (reviews: reviews, meta: res.meta);
  }

  Future<ReviewModel> submitReview(
    String tenantSlug, {
    required String bookingId,
    required int rating,
    String comment = '',
  }) async {
    final res = await _client.post(
      ApiConstants.reviews(tenantSlug),
      data: {
        'bookingId': bookingId,
        'rating': rating,
        'comment': comment.trim(),
      },
    );
    return ReviewModel.fromJson(
        res.data['review'] as Map<String, dynamic>? ?? {});
  }

  Future<ReviewModel> updateReview(
    String tenantSlug,
    String reviewId, {
    int? rating,
    String? comment,
  }) async {
    final res = await _client.patch(
      ApiConstants.reviewDetails(tenantSlug, reviewId),
      data: {
        if (rating != null) 'rating': rating,
        if (comment != null) 'comment': comment.trim(),
      },
    );
    return ReviewModel.fromJson(
        res.data['review'] as Map<String, dynamic>? ?? {});
  }

  Future<void> deleteReview(String tenantSlug, String reviewId) async {
    await _client.delete(ApiConstants.reviewDetails(tenantSlug, reviewId));
  }
}

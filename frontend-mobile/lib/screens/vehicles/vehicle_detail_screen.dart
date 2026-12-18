import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../core/config/app_config.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/review_model.dart';
import '../../models/vehicle_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/tenant_provider.dart';
import '../../providers/vehicle_provider.dart';
import '../../services/review_service.dart';
import '../../widgets/common/empty_state_view.dart';
import '../../widgets/common/status_badge.dart';

class VehicleDetailScreen extends StatefulWidget {
  final String vehicleId;

  const VehicleDetailScreen({super.key, required this.vehicleId});

  @override
  State<VehicleDetailScreen> createState() => _VehicleDetailScreenState();
}

class _VehicleDetailScreenState extends State<VehicleDetailScreen> {
  VehicleModel? _vehicle;
  List<ReviewModel> _reviews = [];
  bool _loading = true;
  String? _error;
  int _activeImageIndex = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _loadData());
  }

  Future<void> _loadData() async {
    final slug = context.read<TenantProvider>().activeSlug;
    if (slug == null) {
      setState(() {
        _loading = false;
        _error = 'No active rental business selected.';
      });
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    final vp = context.read<VehicleProvider>();
    final reviewService = context.read<ReviewService>();

    final vehicle = await vp.fetchVehicleDetails(slug, widget.vehicleId);
    List<ReviewModel> reviews = [];
    try {
      final res = await reviewService.listVehicleReviews(slug, widget.vehicleId);
      reviews = res.reviews;
    } catch (_) {}

    if (!mounted) return;
    setState(() {
      _vehicle = vehicle;
      _reviews = reviews;
      _loading = false;
      _error = vehicle == null ? (vp.error ?? 'Vehicle not found') : null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final tenantProvider = context.watch<TenantProvider>();
    final authProvider = context.watch<AuthProvider>();
    final currency = tenantProvider.settings.currency;
    final terms = tenantProvider.settings.bookingTerms;

    if (_loading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Vehicle Details')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    if (_error != null || _vehicle == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Vehicle Details')),
        body: ErrorStateView(
          message: _error ?? 'Vehicle not found',
          onRetry: _loadData,
        ),
      );
    }

    final vehicle = _vehicle!;

    return Scaffold(
      appBar: AppBar(
        title: Text(vehicle.name),
      ),
      body: RefreshIndicator(
        onRefresh: _loadData,
        child: ListView(
          padding: const EdgeInsets.only(bottom: 100),
          children: [
            // Image Gallery
            SizedBox(
              height: 240,
              child: vehicle.images.isEmpty
                  ? Container(
                      color: AppColors.background,
                      child: const Center(
                        child: Icon(
                          Icons.directions_car_filled_rounded,
                          size: 64,
                          color: AppColors.textMuted,
                        ),
                      ),
                    )
                  : Stack(
                      children: [
                        PageView.builder(
                          itemCount: vehicle.images.length,
                          onPageChanged: (i) =>
                              setState(() => _activeImageIndex = i),
                          itemBuilder: (_, i) {
                            final url =
                                AppConfig.resolveAssetUrl(vehicle.images[i].url);
                            return CachedNetworkImage(
                              imageUrl: url,
                              fit: BoxFit.cover,
                              errorWidget: (_, __, ___) => const Center(
                                child: Icon(Icons.broken_image_outlined,
                                    size: 48),
                              ),
                            );
                          },
                        ),
                        if (vehicle.images.length > 1)
                          Positioned(
                            bottom: 12,
                            right: 12,
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: Colors.black.withValues(alpha: 0.65),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              child: Text(
                                '${_activeImageIndex + 1} / ${vehicle.images.length}',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
            ),

            Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              vehicle.name,
                              style: const TextStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w800,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${vehicle.brand} ${vehicle.model}${vehicle.year != null ? ' • ${vehicle.year}' : ''}',
                              style: const TextStyle(
                                fontSize: 14.5,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                      StatusBadge(
                        status:
                            vehicle.isAvailable ? 'Available' : 'Unavailable',
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Text(
                        Formatters.currency(vehicle.dailyPrice,
                            currency: currency),
                        style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w800,
                          color: AppColors.primary,
                        ),
                      ),
                      const Text(
                        ' / day',
                        style: TextStyle(
                          fontSize: 14,
                          color: AppColors.textMuted,
                        ),
                      ),
                      const Spacer(),
                      if (vehicle.reviewCount > 0)
                        Row(
                          children: [
                            Icon(Icons.star_rounded,
                                color: Colors.amber.shade700, size: 20),
                            const SizedBox(width: 4),
                            Text(
                              '${vehicle.averageRating.toStringAsFixed(1)} (${vehicle.reviewCount} reviews)',
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 13.5,
                              ),
                            ),
                          ],
                        ),
                    ],
                  ),

                  const SizedBox(height: 18),
                  const Text(
                    'Specifications',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 10),
                  GridView.count(
                    crossAxisCount: 2,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    childAspectRatio: 2.9,
                    mainAxisSpacing: 8,
                    crossAxisSpacing: 8,
                    children: [
                      _SpecTile(
                        icon: Icons.category_outlined,
                        label: 'Category',
                        value: vehicle.category?.name ?? 'General',
                      ),
                      _SpecTile(
                        icon: Icons.settings_outlined,
                        label: 'Transmission',
                        value: vehicle.transmission,
                      ),
                      _SpecTile(
                        icon: Icons.local_gas_station_outlined,
                        label: 'Fuel Type',
                        value: vehicle.fuelType,
                      ),
                      _SpecTile(
                        icon: Icons.event_seat_outlined,
                        label: 'Capacity',
                        value: '${vehicle.seatingCapacity} Seats',
                      ),
                    ],
                  ),

                  if (vehicle.branch != null) ...[
                    const SizedBox(height: 18),
                    const Text(
                      'Pickup Branch',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Card(
                      child: ListTile(
                        leading: const Icon(Icons.location_on_outlined,
                            color: AppColors.primary),
                        title: Text(vehicle.branch!.name,
                            style:
                                const TextStyle(fontWeight: FontWeight.w600)),
                        subtitle: Text([
                          if (vehicle.branch!.city.isNotEmpty)
                            vehicle.branch!.city,
                          if (vehicle.branch!.phone.isNotEmpty)
                            vehicle.branch!.phone,
                        ].join(' • ')),
                      ),
                    ),
                  ],

                  if (vehicle.description.isNotEmpty) ...[
                    const SizedBox(height: 18),
                    const Text(
                      'Description',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      vehicle.description,
                      style: const TextStyle(
                        fontSize: 14,
                        height: 1.5,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],

                  if (terms.isNotEmpty) ...[
                    const SizedBox(height: 18),
                    const Text(
                      'Rental Terms',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppColors.border),
                      ),
                      child: Text(
                        terms,
                        style: const TextStyle(
                          fontSize: 13.5,
                          height: 1.45,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ),
                  ],

                  const SizedBox(height: 22),
                  Text(
                    'Customer Reviews (${_reviews.length})',
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 10),
                  if (_reviews.isEmpty)
                    const Text(
                      'No reviews yet for this vehicle.',
                      style: TextStyle(color: AppColors.textMuted),
                    )
                  else
                    ..._reviews.map(
                      (r) => Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    r.customer?.fullName ?? 'Customer',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  Row(
                                    children: List.generate(
                                      5,
                                      (i) => Icon(
                                        i < r.rating
                                            ? Icons.star_rounded
                                            : Icons.star_border_rounded,
                                        size: 16,
                                        color: Colors.amber.shade700,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              if (r.comment.isNotEmpty) ...[
                                const SizedBox(height: 6),
                                Text(
                                  r.comment,
                                  style: const TextStyle(
                                    fontSize: 13.5,
                                    color: AppColors.textSecondary,
                                  ),
                                ),
                              ],
                              if (r.createdAt != null) ...[
                                const SizedBox(height: 6),
                                Text(
                                  Formatters.date(r.createdAt),
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    color: AppColors.textMuted,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 14),
          decoration: const BoxDecoration(
            color: AppColors.surface,
            border: Border(top: BorderSide(color: AppColors.border)),
          ),
          child: ElevatedButton(
            onPressed: !vehicle.isAvailable
                ? null
                : () {
                    if (!authProvider.isAuthenticated) {
                      context.push('/login');
                      return;
                    }
                    context.push('/book/${vehicle.id}', extra: vehicle);
                  },
            child: Text(
              !vehicle.isAvailable
                  ? 'Currently Unavailable'
                  : authProvider.isAuthenticated
                      ? 'Book Now'
                      : 'Sign In to Book',
            ),
          ),
        ),
      ),
    );
  }
}

class _SpecTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;

  const _SpecTile({
    required this.icon,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Icon(icon, size: 18, color: AppColors.primary),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 11,
                    color: AppColors.textMuted,
                  ),
                ),
                Text(
                  value,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

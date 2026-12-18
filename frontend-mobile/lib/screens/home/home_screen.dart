import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/tenant_provider.dart';
import '../../providers/vehicle_provider.dart';
import '../../services/vehicle_service.dart';
import '../../widgets/common/empty_state_view.dart';
import '../../widgets/common/tenant_logo.dart';
import '../../widgets/common/tenant_switcher.dart';
import '../../widgets/vehicle/vehicle_card.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final slug = context.read<TenantProvider>().activeSlug;
      final vp = context.read<VehicleProvider>();
      if (slug != null && vp.loadedTenantSlug != slug) {
        vp.initializeForTenant(slug);
      }
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    final slug = context.read<TenantProvider>().activeSlug;
    if (slug == null) return;
    await context.read<VehicleProvider>().initializeForTenant(slug);
  }

  @override
  Widget build(BuildContext context) {
    final tenantProvider = context.watch<TenantProvider>();
    final authProvider = context.watch<AuthProvider>();
    final vehicleProvider = context.watch<VehicleProvider>();

    final tenant = tenantProvider.activeTenant;
    if (tenant == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('RentEasy')),
        body: EmptyStateView(
          icon: Icons.storefront_rounded,
          title: 'Select a Rental Business',
          subtitle:
              'Choose a rental company to browse their live fleet and make bookings.',
          actionLabel: 'Discover Businesses',
          onAction: () => context.go('/discover'),
        ),
      );
    }

    final currency = tenantProvider.settings.currency;
    final availableVehicles =
        vehicleProvider.vehicles.where((v) => v.isAvailable).toList();
    final featured = availableVehicles.isNotEmpty
        ? availableVehicles.take(5).toList()
        : vehicleProvider.vehicles.take(5).toList();

    final firstName = authProvider.user?.fullName.split(' ').first ?? 'Guest';
    final isMember = authProvider.hasMembershipFor(tenant.slug);

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 16,
        title: InkWell(
          onTap: () => TenantSessionCoordinator.showSwitchSheet(context),
          borderRadius: BorderRadius.circular(12),
          child: Row(
            children: [
              TenantLogo(logoUrl: tenant.logoUrl, size: 36, borderRadius: 10),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            tenant.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        const SizedBox(width: 4),
                        const Icon(Icons.keyboard_arrow_down_rounded, size: 18),
                      ],
                    ),
                    Text(
                      'RentEasy Storefront • /${tenant.slug}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.swap_horiz_rounded),
            tooltip: 'Switch Business',
            onPressed: () => TenantSessionCoordinator.showSwitchSheet(context),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          children: [
            // Hero welcome banner
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF121923), Color(0xFF202A36)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(18),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Hello, $firstName 👋',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    tenant.description.isNotEmpty
                        ? tenant.description
                        : 'Browse available vehicles from ${tenant.name}.',
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.85),
                      fontSize: 13.5,
                    ),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: _searchController,
                    textInputAction: TextInputAction.search,
                    onSubmitted: (query) {
                      context.read<VehicleProvider>().loadVehicles(
                            tenant.slug,
                            newFilters: VehicleFilterParams(search: query),
                          );
                      context.go('/explore');
                    },
                    decoration: InputDecoration(
                      hintText: 'Search vehicle name, brand or model...',
                      filled: true,
                      fillColor: Colors.white,
                      contentPadding: const EdgeInsets.symmetric(vertical: 12),
                      prefixIcon: const Icon(Icons.search_rounded),
                      suffixIcon: IconButton(
                        icon: const Icon(Icons.arrow_forward_rounded),
                        onPressed: () {
                          context.read<VehicleProvider>().loadVehicles(
                                tenant.slug,
                                newFilters: VehicleFilterParams(
                                  search: _searchController.text,
                                ),
                              );
                          context.go('/explore');
                        },
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Membership prompt if authenticated but not yet a member of this tenant
            if (authProvider.isAuthenticated && !isMember) ...[
              const SizedBox(height: 14),
              Card(
                color: AppColors.info.withValues(alpha: 0.06),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      const Icon(Icons.person_add_alt_1_rounded,
                          color: AppColors.primary),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'Join ${tenant.name} to book vehicles and track rentals.',
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        onPressed: tenantProvider.isLoading
                            ? null
                            : () async {
                                final ok =
                                    await tenantProvider.joinActiveTenant();
                                if (ok && context.mounted) {
                                  await context
                                      .read<AuthProvider>()
                                      .refreshProfileAndMemberships();
                                  if (context.mounted) {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(
                                          content: Text(
                                              'Joined ${tenant.name}!')),
                                    );
                                  }
                                }
                              },
                        child: const Text('Join'),
                      ),
                    ],
                  ),
                ),
              ),
            ],

            // Categories
            if (vehicleProvider.categories.isNotEmpty) ...[
              const SizedBox(height: 20),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Vehicle Categories',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  TextButton(
                    onPressed: () {
                      context
                          .read<VehicleProvider>()
                          .loadVehicles(tenant.slug, newFilters: const VehicleFilterParams());
                      context.go('/explore');
                    },
                    child: const Text('See All'),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              SizedBox(
                height: 40,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: vehicleProvider.categories.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 8),
                  itemBuilder: (context, index) {
                    final cat = vehicleProvider.categories[index];
                    return ActionChip(
                      label: Text(cat.name),
                      onPressed: () {
                        context.read<VehicleProvider>().loadVehicles(
                              tenant.slug,
                              newFilters:
                                  VehicleFilterParams(categoryId: cat.id),
                            );
                        context.go('/explore');
                      },
                    );
                  },
                ),
              ),
            ],

            // Branches summary
            if (vehicleProvider.branches.isNotEmpty) ...[
              const SizedBox(height: 20),
              const Text(
                'Pickup Branches',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 8),
              SizedBox(
                height: 76,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: vehicleProvider.branches.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 10),
                  itemBuilder: (context, index) {
                    final branch = vehicleProvider.branches[index];
                    return InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () {
                        context.read<VehicleProvider>().loadVehicles(
                              tenant.slug,
                              newFilters:
                                  VehicleFilterParams(branchId: branch.id),
                            );
                        context.go('/explore');
                      },
                      child: Container(
                        width: 210,
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.surface,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: AppColors.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Row(
                              children: [
                                const Icon(Icons.location_on_outlined,
                                    size: 16, color: AppColors.primary),
                                const SizedBox(width: 4),
                                Expanded(
                                  child: Text(
                                    branch.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 13.5,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(
                              branch.address.formatted.isNotEmpty
                                  ? branch.address.formatted
                                  : 'Branch Code: ${branch.code}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppColors.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],

            // Featured Vehicles
            const SizedBox(height: 22),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Featured Fleet',
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                TextButton(
                  onPressed: () => context.go('/explore'),
                  child: const Text('Explore All'),
                ),
              ],
            ),
            const SizedBox(height: 8),
            if (vehicleProvider.isLoading && featured.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 40),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (vehicleProvider.error != null && featured.isEmpty)
              ErrorStateView(
                message: vehicleProvider.error!,
                onRetry: _refresh,
              )
            else if (featured.isEmpty)
              const EmptyStateView(
                icon: Icons.directions_car_outlined,
                title: 'No Vehicles Yet',
                subtitle:
                    'This rental business has not published any vehicles yet.',
              )
            else
              ...featured.map(
                (vehicle) => Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: VehicleCard(
                    vehicle: vehicle,
                    currency: currency,
                    onTap: () => context.push('/vehicles/${vehicle.id}'),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

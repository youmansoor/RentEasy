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

    final firstName =
        authProvider.user?.fullName.split(' ').first ?? 'Guest';
    final isMember = authProvider.hasMembershipFor(tenant.slug);

    return Scaffold(
      // ── AppBar ──────────────────────────────────────────────────────
      appBar: AppBar(
        titleSpacing: 16,
        title: InkWell(
          onTap: () => TenantSessionCoordinator.showSwitchSheet(context),
          borderRadius: BorderRadius.circular(10),
          child: Row(
            children: [
              TenantLogo(logoUrl: tenant.logoUrl, size: 34, borderRadius: 9),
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
                              fontFamily: 'Inter',
                              fontSize: 15.5,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -0.2,
                              color: AppColors.textPrimary,
                            ),
                          ),
                        ),
                        const SizedBox(width: 3),
                        const Icon(
                          Icons.keyboard_arrow_down_rounded,
                          size: 16,
                          color: AppColors.textMuted,
                        ),
                      ],
                    ),
                    Text(
                      '/${tenant.slug}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontFamily: 'Inter',
                        fontSize: 11,
                        color: AppColors.textMuted,
                        fontWeight: FontWeight.w500,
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
            color: AppColors.textMuted,
            onPressed: () =>
                TenantSessionCoordinator.showSwitchSheet(context),
          ),
        ],
      ),

      // ── Body ────────────────────────────────────────────────────────
      body: RefreshIndicator(
        onRefresh: _refresh,
        color: AppColors.primary,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
          children: [
            // ── Hero welcome banner ────────────────────────────────
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [AppColors.brandDark, Color(0xFF1A2535)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(20),
                boxShadow: [AppShadows.elevated],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Hello, $firstName 👋',
                              style: const TextStyle(
                                fontFamily: 'Inter',
                                color: Colors.white,
                                fontSize: 20,
                                fontWeight: FontWeight.w800,
                                letterSpacing: -0.4,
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
                                fontFamily: 'Inter',
                                color: Colors.white.withValues(alpha: 0.6),
                                fontSize: 13,
                                height: 1.5,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 5),
                        decoration: BoxDecoration(
                          color: AppColors.voltAccent.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(
                            color: AppColors.voltAccent.withValues(alpha: 0.3),
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(Icons.circle,
                                size: 7, color: AppColors.voltAccent),
                            const SizedBox(width: 5),
                            Text(
                              'Live',
                              style: TextStyle(
                                fontFamily: 'Inter',
                                color: AppColors.voltAccent,
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  // Search field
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
                      hintText: 'Search vehicles…',
                      filled: true,
                      fillColor: Colors.white,
                      contentPadding: const EdgeInsets.symmetric(vertical: 12),
                      prefixIcon: const Icon(Icons.search_rounded,
                          color: AppColors.textMuted),
                      suffixIcon: IconButton(
                        icon: const Icon(Icons.arrow_forward_rounded,
                            color: AppColors.primary),
                        onPressed: () {
                          context.read<VehicleProvider>().loadVehicles(
                                tenant.slug,
                                newFilters: VehicleFilterParams(
                                    search: _searchController.text),
                              );
                          context.go('/explore');
                        },
                      ),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: BorderSide.none,
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: BorderSide.none,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // ── Membership prompt ──────────────────────────────────
            if (authProvider.isAuthenticated && !isMember) ...[
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AppColors.primarySoft,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: AppColors.primary.withValues(alpha: 0.2)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.person_add_alt_1_rounded,
                        color: AppColors.primary, size: 20),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Join ${tenant.name} to book vehicles and track rentals.',
                        style: const TextStyle(
                          fontFamily: 'Inter',
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: AppColors.primary,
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
                                        content: Text('Joined ${tenant.name}!')),
                                  );
                                }
                              }
                            },
                      style: FilledButton.styleFrom(
                        minimumSize: Size.zero,
                        padding: const EdgeInsets.symmetric(
                            horizontal: 14, vertical: 8),
                      ),
                      child: const Text('Join'),
                    ),
                  ],
                ),
              ),
            ],

            // ── Vehicle Categories ─────────────────────────────────
            if (vehicleProvider.categories.isNotEmpty) ...[
              const SizedBox(height: 24),
              _SectionHeader(
                title: 'Categories',
                onSeeAll: () {
                  context.read<VehicleProvider>().loadVehicles(
                        tenant.slug,
                        newFilters: const VehicleFilterParams(),
                      );
                  context.go('/explore');
                },
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 38,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: vehicleProvider.categories.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 8),
                  itemBuilder: (context, index) {
                    final cat = vehicleProvider.categories[index];
                    return ActionChip(
                      label: Text(
                        cat.name,
                        style: const TextStyle(fontFamily: 'Inter'),
                      ),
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

            // ── Branches ──────────────────────────────────────────
            if (vehicleProvider.branches.isNotEmpty) ...[
              const SizedBox(height: 22),
              const _SectionHeader(title: 'Pickup Branches'),
              const SizedBox(height: 10),
              SizedBox(
                height: 76,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: vehicleProvider.branches.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 10),
                  itemBuilder: (context, index) {
                    final branch = vehicleProvider.branches[index];
                    return InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () {
                        context.read<VehicleProvider>().loadVehicles(
                              tenant.slug,
                              newFilters:
                                  VehicleFilterParams(branchId: branch.id),
                            );
                        context.go('/explore');
                      },
                      child: Container(
                        width: 200,
                        padding: const EdgeInsets.all(13),
                        decoration: BoxDecoration(
                          color: AppColors.surface,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppColors.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Row(
                              children: [
                                const Icon(Icons.location_on_rounded,
                                    size: 15, color: AppColors.primary),
                                const SizedBox(width: 5),
                                Expanded(
                                  child: Text(
                                    branch.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontFamily: 'Inter',
                                      fontWeight: FontWeight.w700,
                                      fontSize: 13,
                                      color: AppColors.textPrimary,
                                      letterSpacing: -0.1,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(
                              branch.address.formatted.isNotEmpty
                                  ? branch.address.formatted
                                  : 'Code: ${branch.code}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontFamily: 'Inter',
                                fontSize: 11.5,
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

            // ── Featured Fleet ────────────────────────────────────
            const SizedBox(height: 24),
            _SectionHeader(
              title: 'Featured Fleet',
              onSeeAll: () => context.go('/explore'),
            ),
            const SizedBox(height: 10),

            if (vehicleProvider.isLoading && featured.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 48),
                child: Center(
                  child: CircularProgressIndicator(
                    color: AppColors.primary,
                    strokeWidth: 2,
                  ),
                ),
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

// ── Section header widget ───────────────────────────────────────────────────
class _SectionHeader extends StatelessWidget {
  final String title;
  final VoidCallback? onSeeAll;

  const _SectionHeader({required this.title, this.onSeeAll});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Text(
          title,
          style: const TextStyle(
            fontFamily: 'Inter',
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: AppColors.textPrimary,
            letterSpacing: -0.2,
          ),
        ),
        if (onSeeAll != null)
          TextButton(
            onPressed: onSeeAll,
            child: const Text('See All'),
          ),
      ],
    );
  }
}

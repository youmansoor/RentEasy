import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/booking_provider.dart';
import '../../providers/payment_provider.dart';
import '../../providers/tenant_provider.dart';
import '../../providers/vehicle_provider.dart';
import 'tenant_logo.dart';

class TenantSessionCoordinator {
  static Future<bool> switchTenant(BuildContext context, String slug) async {
    final tenantProvider = context.read<TenantProvider>();
    final vehicleProvider = context.read<VehicleProvider>();
    final bookingProvider = context.read<BookingProvider>();
    final paymentProvider = context.read<PaymentProvider>();

    // Strictly isolate tenant state before switching
    vehicleProvider.clearTenantData();
    bookingProvider.clearTenantData();
    paymentProvider.clearTenantData();

    final ok = await tenantProvider.selectTenantBySlug(slug);
    if (ok && tenantProvider.activeSlug != null) {
      await vehicleProvider.initializeForTenant(tenantProvider.activeSlug!);
    }
    return ok;
  }

  static void showSwitchSheet(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => const _TenantSwitchSheet(),
    );
  }
}

class _TenantSwitchSheet extends StatelessWidget {
  const _TenantSwitchSheet();

  @override
  Widget build(BuildContext context) {
    final tenantProvider = context.watch<TenantProvider>();
    final authProvider = context.watch<AuthProvider>();

    final memberships = authProvider.activeTenantMemberships;
    final recent = tenantProvider.recentTenants;
    final activeSlug = tenantProvider.activeSlug;

    // Combine authorized memberships and recently visited businesses without duplicates
    final seen = <String>{};
    final items = <({String name, String slug, String logoUrl, String subtitle})>[];

    for (final m in memberships) {
      final t = m.tenant;
      if (t != null && seen.add(t.slug.toLowerCase())) {
        items.add((
          name: t.name,
          slug: t.slug,
          logoUrl: t.logoUrl,
          subtitle: 'Member (${m.role}) • /${t.slug}',
        ));
      }
    }

    for (final t in recent) {
      if (seen.add(t.slug.toLowerCase())) {
        items.add((
          name: t.name,
          slug: t.slug,
          logoUrl: t.logoUrl,
          subtitle: t.locationLabel.isNotEmpty
              ? '${t.locationLabel} • /${t.slug}'
              : '/${t.slug}',
        ));
      }
    }

    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Switch Rental Business',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                TextButton.icon(
                  onPressed: () {
                    Navigator.of(context).pop();
                    context.push('/discover');
                  },
                  icon: const Icon(Icons.search_rounded, size: 18),
                  label: const Text('Discover'),
                ),
              ],
            ),
            const SizedBox(height: 8),
            if (items.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 20),
                child: Text(
                  'No other rental businesses found yet. Tap Discover to enter a business slug or link.',
                  style: TextStyle(color: AppColors.textSecondary),
                ),
              )
            else
              ConstrainedBox(
                constraints: const BoxConstraints(maxHeight: 320),
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: items.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (ctx, i) {
                    final item = items[i];
                    final isSelected = item.slug.toLowerCase() ==
                        (activeSlug ?? '').toLowerCase();
                    return ListTile(
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                        side: BorderSide(
                          color: isSelected
                              ? AppColors.primary
                              : AppColors.border,
                          width: isSelected ? 1.5 : 1,
                        ),
                      ),
                      leading: TenantLogo(logoUrl: item.logoUrl, size: 40),
                      title: Text(
                        item.name,
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                      subtitle: Text(
                        item.subtitle,
                        style: const TextStyle(fontSize: 12),
                      ),
                      trailing: isSelected
                          ? const Icon(Icons.check_circle_rounded,
                              color: AppColors.primary)
                          : const Icon(Icons.chevron_right_rounded),
                      onTap: () async {
                        Navigator.of(ctx).pop();
                        if (!isSelected) {
                          final ok = await TenantSessionCoordinator.switchTenant(
                              context, item.slug);
                          if (!ok && context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  tenantProvider.error ??
                                      'Unable to switch to ${item.name}',
                                ),
                              ),
                            );
                          }
                        }
                      },
                    );
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../providers/auth_provider.dart';
import '../../providers/payment_provider.dart';
import '../../providers/tenant_provider.dart';
import '../../widgets/common/empty_state_view.dart';
import '../../widgets/common/status_badge.dart';
import '../../widgets/common/tenant_switcher.dart';

class PaymentsScreen extends StatefulWidget {
  const PaymentsScreen({super.key});

  @override
  State<PaymentsScreen> createState() => _PaymentsScreenState();
}

class _PaymentsScreenState extends State<PaymentsScreen> {
  static const _statuses = <String?>[null, 'Unpaid', 'Pending', 'Paid', 'Refunded'];
  String? _selectedStatus;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    final slug = context.read<TenantProvider>().activeSlug;
    if (!auth.isAuthenticated || slug == null) return;
    if (!auth.hasMembershipFor(slug)) return;
    await context
        .read<PaymentProvider>()
        .loadMyPayments(slug, status: _selectedStatus);
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = context.watch<AuthProvider>();
    final tenantProvider = context.watch<TenantProvider>();
    final paymentProvider = context.watch<PaymentProvider>();

    final tenant = tenantProvider.activeTenant;

    if (!authProvider.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('Payments')),
        body: EmptyStateView(
          icon: Icons.lock_outline_rounded,
          title: 'Sign In Required',
          subtitle: 'Sign in to view your rental payment records.',
          actionLabel: 'Sign In',
          onAction: () => context.push('/login'),
        ),
      );
    }

    if (tenant == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Payments')),
        body: EmptyStateView(
          icon: Icons.storefront_rounded,
          title: 'Select a Business',
          subtitle: 'Choose a rental business to view payment history.',
          actionLabel: 'Discover Businesses',
          onAction: () => context.go('/discover'),
        ),
      );
    }

    if (!authProvider.hasMembershipFor(tenant.slug)) {
      return Scaffold(
        appBar: AppBar(title: const Text('Payments')),
        body: EmptyStateView(
          icon: Icons.person_add_alt_1_rounded,
          title: 'Join ${tenant.name}',
          subtitle: 'Join this business to view your rental payment history.',
          actionLabel: 'Join Business',
          onAction: () async {
            final ok = await tenantProvider.joinActiveTenant();
            if (ok && context.mounted) {
              await authProvider.refreshProfileAndMemberships();
              await _load();
            }
          },
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Payment Records'),
            Text(
              tenant.name,
              style: const TextStyle(
                fontSize: 12,
                color: AppColors.textMuted,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.swap_horiz_rounded),
            onPressed: () => TenantSessionCoordinator.showSwitchSheet(context),
          ),
        ],
      ),
      body: Column(
        children: [
          SizedBox(
            height: 46,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              itemCount: _statuses.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, i) {
                final status = _statuses[i];
                return ChoiceChip(
                  label: Text(status ?? 'All'),
                  selected: _selectedStatus == status,
                  onSelected: (_) {
                    setState(() => _selectedStatus = status);
                    paymentProvider.loadMyPayments(tenant.slug, status: status);
                  },
                );
              },
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: _load,
              child: _buildBody(paymentProvider, tenant.name),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBody(PaymentProvider pp, String businessName) {
    if (pp.isLoading && pp.payments.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (pp.error != null && pp.payments.isEmpty) {
      return ErrorStateView(message: pp.error!, onRetry: _load);
    }
    if (pp.payments.isEmpty) {
      return EmptyStateView(
        icon: Icons.receipt_long_outlined,
        title: 'No Payment Records',
        subtitle:
            'Your rental payment records for $businessName will appear here.',
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      itemCount: pp.payments.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, i) {
        final p = pp.payments[i];
        return Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      p.booking?.bookingCode ?? 'Booking Payment',
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 15,
                      ),
                    ),
                    StatusBadge(status: p.status),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  '$businessName • ${p.paymentMethod}',
                  style: const TextStyle(
                    fontSize: 13,
                    color: AppColors.textSecondary,
                  ),
                ),
                if (p.transactionReference.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    'Ref: ${p.transactionReference}',
                    style: const TextStyle(
                      fontSize: 12.5,
                      color: AppColors.textMuted,
                    ),
                  ),
                ],
                const Divider(height: 18),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      Formatters.date(p.paidAt ?? p.createdAt),
                      style: const TextStyle(
                        fontSize: 12.5,
                        color: AppColors.textMuted,
                      ),
                    ),
                    Text(
                      Formatters.currency(p.amount, currency: p.currency),
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                        color: AppColors.primary,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

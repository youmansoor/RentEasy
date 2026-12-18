import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/booking_provider.dart';
import '../../providers/tenant_provider.dart';
import '../../widgets/booking/booking_card.dart';
import '../../widgets/common/empty_state_view.dart';
import '../../widgets/common/tenant_switcher.dart';

class MyBookingsScreen extends StatefulWidget {
  const MyBookingsScreen({super.key});

  @override
  State<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class _MyBookingsScreenState extends State<MyBookingsScreen> {
  static const _statuses = <String?>[
    null,
    'Pending',
    'Confirmed',
    'Completed',
    'Cancelled',
    'Rejected',
  ];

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
        .read<BookingProvider>()
        .loadMyBookings(slug, status: _selectedStatus);
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = context.watch<AuthProvider>();
    final tenantProvider = context.watch<TenantProvider>();
    final bookingProvider = context.watch<BookingProvider>();

    final tenant = tenantProvider.activeTenant;

    if (!authProvider.isAuthenticated) {
      return Scaffold(
        appBar: AppBar(title: const Text('My Bookings')),
        body: EmptyStateView(
          icon: Icons.lock_outline_rounded,
          title: 'Sign In Required',
          subtitle: 'Sign in to view and manage your vehicle bookings.',
          actionLabel: 'Sign In',
          onAction: () => context.push('/login'),
        ),
      );
    }

    if (tenant == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('My Bookings')),
        body: EmptyStateView(
          icon: Icons.storefront_rounded,
          title: 'Select a Business',
          subtitle: 'Choose a rental business to view your bookings with them.',
          actionLabel: 'Discover Businesses',
          onAction: () => context.go('/discover'),
        ),
      );
    }

    if (!authProvider.hasMembershipFor(tenant.slug)) {
      return Scaffold(
        appBar: AppBar(
          title: const Text('My Bookings'),
          actions: [
            IconButton(
              icon: const Icon(Icons.swap_horiz_rounded),
              onPressed: () => TenantSessionCoordinator.showSwitchSheet(context),
            ),
          ],
        ),
        body: EmptyStateView(
          icon: Icons.person_add_alt_1_rounded,
          title: 'Join ${tenant.name}',
          subtitle:
              'Become a customer member of ${tenant.name} to view bookings and rent vehicles.',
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

    final currency = tenantProvider.settings.currency;

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('My Bookings'),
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
            tooltip: 'Switch Business',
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
                final isSelected = _selectedStatus == status;
                return ChoiceChip(
                  label: Text(status ?? 'All'),
                  selected: isSelected,
                  onSelected: (_) {
                    setState(() => _selectedStatus = status);
                    bookingProvider.loadMyBookings(tenant.slug, status: status);
                  },
                );
              },
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: _load,
              child: _buildBody(bookingProvider, tenant.name, currency),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBody(
    BookingProvider bp,
    String businessName,
    String currency,
  ) {
    if (bp.isLoading && bp.bookings.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (bp.error != null && bp.bookings.isEmpty) {
      return ErrorStateView(message: bp.error!, onRetry: _load);
    }
    if (bp.bookings.isEmpty) {
      return EmptyStateView(
        icon: Icons.calendar_today_outlined,
        title: 'No Bookings Found',
        subtitle: _selectedStatus == null
            ? 'You have not created any bookings with $businessName yet.'
            : 'No $_selectedStatus bookings found.',
        actionLabel: 'Browse Fleet',
        onAction: () => context.go('/explore'),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      itemCount: bp.bookings.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (_, i) {
        final booking = bp.bookings[i];
        return BookingCard(
          booking: booking,
          businessName: businessName,
          currency: currency,
          onTap: () => context.push('/bookings/${booking.id}'),
        );
      },
    );
  }
}

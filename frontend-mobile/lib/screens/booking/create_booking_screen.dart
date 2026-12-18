import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/vehicle_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/booking_provider.dart';
import '../../providers/tenant_provider.dart';
import '../../providers/vehicle_provider.dart';
import '../../widgets/common/empty_state_view.dart';
import '../../widgets/common/status_badge.dart';

class CreateBookingScreen extends StatefulWidget {
  final String vehicleId;
  final VehicleModel? initialVehicle;

  const CreateBookingScreen({
    super.key,
    required this.vehicleId,
    this.initialVehicle,
  });

  @override
  State<CreateBookingScreen> createState() => _CreateBookingScreenState();
}

class _CreateBookingScreenState extends State<CreateBookingScreen> {
  VehicleModel? _vehicle;
  bool _loadingVehicle = false;
  DateTime? _pickupDate;
  DateTime? _returnDate;
  final _notesController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _vehicle = widget.initialVehicle;
    final now = DateTime.now();
    _pickupDate = DateTime(now.year, now.month, now.day + 1, 9, 0);
    _returnDate = DateTime(now.year, now.month, now.day + 3, 9, 0);

    if (_vehicle == null) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _loadVehicle());
    }
  }

  Future<void> _loadVehicle() async {
    final slug = context.read<TenantProvider>().activeSlug;
    if (slug == null) return;
    setState(() => _loadingVehicle = true);
    final v = await context
        .read<VehicleProvider>()
        .fetchVehicleDetails(slug, widget.vehicleId);
    if (!mounted) return;
    setState(() {
      _vehicle = v;
      _loadingVehicle = false;
    });
  }

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _pickDate({required bool isPickup}) async {
    final now = DateTime.now();
    final initial = isPickup
        ? (_pickupDate ?? now.add(const Duration(days: 1)))
        : (_returnDate ??
            (_pickupDate ?? now).add(const Duration(days: 1)));

    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(now.year, now.month, now.day),
      lastDate: now.add(const Duration(days: 365)),
    );
    if (picked == null) return;

    setState(() {
      final withTime = DateTime(picked.year, picked.month, picked.day, 9, 0);
      if (isPickup) {
        _pickupDate = withTime;
        if (_returnDate == null || !_returnDate!.isAfter(withTime)) {
          _returnDate = withTime.add(const Duration(days: 1));
        }
      } else {
        _returnDate = withTime;
      }
    });
  }

  Future<void> _submitBooking() async {
    final tenantProvider = context.read<TenantProvider>();
    final authProvider = context.read<AuthProvider>();
    final bookingProvider = context.read<BookingProvider>();

    final slug = tenantProvider.activeSlug;
    final vehicle = _vehicle;
    if (slug == null || vehicle == null || _pickupDate == null || _returnDate == null) {
      return;
    }

    if (!_returnDate!.isAfter(_pickupDate!)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Return date must be after pickup date.')),
      );
      return;
    }

    final days = Formatters.calculateRentalDays(_pickupDate!, _returnDate!);
    final minDays = tenantProvider.settings.minRentalDays;
    final maxDays = tenantProvider.settings.maxRentalDays;
    if (days < minDays || days > maxDays) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Rental duration must be between $minDays and $maxDays days.',
          ),
        ),
      );
      return;
    }

    // Ensure customer has membership for this tenant before submitting
    if (!authProvider.hasMembershipFor(slug)) {
      final joined = await tenantProvider.joinActiveTenant();
      if (!joined) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              tenantProvider.error ??
                  'You must join this rental business before booking.',
            ),
          ),
        );
        return;
      }
      await authProvider.refreshProfileAndMemberships();
    }

    final created = await bookingProvider.createBooking(
      slug,
      vehicleId: vehicle.id,
      pickupDate: _pickupDate!,
      returnDate: _returnDate!,
      notes: _notesController.text,
    );

    if (!mounted) return;
    if (created != null) {
      // Refresh bookings list in background
      bookingProvider.loadMyBookings(slug);
      await showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => AlertDialog(
          title: const Text('Booking Submitted'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Reference: ${created.bookingCode}',
                  style: const TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              Row(
                children: [
                  const Text('Status: '),
                  StatusBadge(status: created.status),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                'Total: ${Formatters.currency(created.totalAmount, currency: tenantProvider.settings.currency)} (${created.rentalDays} day${created.rentalDays > 1 ? 's' : ''})',
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(ctx).pop();
                context.go('/bookings');
              },
              child: const Text('View My Bookings'),
            ),
          ],
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(bookingProvider.error ?? 'Failed to create booking.'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final tenantProvider = context.watch<TenantProvider>();
    final bookingProvider = context.watch<BookingProvider>();
    final tenant = tenantProvider.activeTenant;

    if (_loadingVehicle) {
      return Scaffold(
        appBar: AppBar(title: const Text('Book Vehicle')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    if (tenant == null || _vehicle == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Book Vehicle')),
        body: ErrorStateView(
          message: 'Vehicle or business details could not be loaded.',
          onRetry: _loadVehicle,
        ),
      );
    }

    final vehicle = _vehicle!;
    final currency = tenantProvider.settings.currency;
    final days = (_pickupDate != null && _returnDate != null)
        ? Formatters.calculateRentalDays(_pickupDate!, _returnDate!)
        : 0;
    final estimatedTotal = days * vehicle.dailyPrice;

    return Scaffold(
      appBar: AppBar(title: const Text('Confirm Booking')),
      body: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    tenant.name,
                    style: const TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: AppColors.primary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    vehicle.name,
                    style: const TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '${vehicle.brand} ${vehicle.model} • ${Formatters.currency(vehicle.dailyPrice, currency: currency)} / day',
                    style: const TextStyle(
                      fontSize: 13.5,
                      color: AppColors.textSecondary,
                    ),
                  ),
                  if (vehicle.branch != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      'Branch: ${vehicle.branch!.name}',
                      style: const TextStyle(
                        fontSize: 12.5,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 18),
          const Text(
            'Select Rental Dates',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _DateCard(
                  label: 'Pickup Date',
                  value: Formatters.date(_pickupDate),
                  onTap: () => _pickDate(isPickup: true),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _DateCard(
                  label: 'Return Date',
                  value: Formatters.date(_returnDate),
                  onTap: () => _pickDate(isPickup: false),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            'Allowed duration: ${tenantProvider.settings.minRentalDays} to ${tenantProvider.settings.maxRentalDays} days',
            style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
          ),
          const SizedBox(height: 18),
          TextField(
            controller: _notesController,
            maxLines: 3,
            maxLength: 1000,
            decoration: const InputDecoration(
              labelText: 'Notes / Pickup Instructions (Optional)',
              alignLabelWithHint: true,
            ),
          ),
          const SizedBox(height: 14),
          Card(
            color: AppColors.background,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  _SummaryRow(
                    label: 'Estimated Duration',
                    value: '$days day${days == 1 ? '' : 's'}',
                  ),
                  const SizedBox(height: 8),
                  _SummaryRow(
                    label: 'Daily Rate',
                    value: Formatters.currency(vehicle.dailyPrice,
                        currency: currency),
                  ),
                  const Divider(height: 20),
                  _SummaryRow(
                    label: 'Estimated Total',
                    value: Formatters.currency(estimatedTotal,
                        currency: currency),
                    isBold: true,
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Final availability and total amount are verified by the backend upon submission.',
                    style: TextStyle(fontSize: 11.5, color: AppColors.textMuted),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 22),
          ElevatedButton(
            onPressed: bookingProvider.isSubmitting ? null : _submitBooking,
            child: bookingProvider.isSubmitting
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.white,
                    ),
                  )
                : const Text('Submit Booking Request'),
          ),
        ],
      ),
    );
  }
}

class _DateCard extends StatelessWidget {
  final String label;
  final String value;
  final VoidCallback onTap;

  const _DateCard({
    required this.label,
    required this.value,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppColors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
            ),
            const SizedBox(height: 4),
            Row(
              children: [
                const Icon(Icons.calendar_today_outlined,
                    size: 15, color: AppColors.primary),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    value,
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  final String label;
  final String value;
  final bool isBold;

  const _SummaryRow({
    required this.label,
    required this.value,
    this.isBold = false,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: isBold ? 15 : 13.5,
            fontWeight: isBold ? FontWeight.w700 : FontWeight.w500,
            color: isBold ? AppColors.textPrimary : AppColors.textSecondary,
          ),
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: isBold ? 17 : 13.5,
            fontWeight: isBold ? FontWeight.w800 : FontWeight.w600,
            color: isBold ? AppColors.primary : AppColors.textPrimary,
          ),
        ),
      ],
    );
  }
}

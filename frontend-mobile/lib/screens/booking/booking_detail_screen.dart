import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import '../../models/booking_model.dart';
import '../../providers/booking_provider.dart';
import '../../providers/payment_provider.dart';
import '../../providers/tenant_provider.dart';
import '../../widgets/common/empty_state_view.dart';
import '../../widgets/common/status_badge.dart';
import '../reviews/submit_review_sheet.dart';

class BookingDetailScreen extends StatefulWidget {
  final String bookingId;

  const BookingDetailScreen({super.key, required this.bookingId});

  @override
  State<BookingDetailScreen> createState() => _BookingDetailScreenState();
}

class _BookingDetailScreenState extends State<BookingDetailScreen> {
  BookingModel? _booking;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    final slug = context.read<TenantProvider>().activeSlug;
    if (slug == null) {
      setState(() {
        _loading = false;
        _error = 'No active business selected.';
      });
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    final bp = context.read<BookingProvider>();
    final result = await bp.getBookingDetails(slug, widget.bookingId);
    if (!mounted) return;
    setState(() {
      _booking = result;
      _loading = false;
      _error = result == null ? (bp.error ?? 'Booking not found') : null;
    });
  }

  Future<void> _cancelBooking() async {
    final slug = context.read<TenantProvider>().activeSlug;
    if (slug == null || _booking == null) return;

    final reasonController = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Cancel Booking?'),
        content: TextField(
          controller: reasonController,
          decoration: const InputDecoration(
            labelText: 'Cancellation Reason (Optional)',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Keep Booking'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: FilledButton.styleFrom(backgroundColor: AppColors.error),
            child: const Text('Confirm Cancel'),
          ),
        ],
      ),
    );

    if (confirmed != true || !mounted) return;
    final ok = await context.read<BookingProvider>().cancelBooking(
          slug,
          _booking!.id,
          reason: reasonController.text,
        );
    if (!mounted) return;
    if (ok) {
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Booking cancelled successfully.')),
        );
      }
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            context.read<BookingProvider>().error ??
                'Unable to cancel booking.',
          ),
        ),
      );
    }
  }

  Future<void> _openReviewSheet() async {
    final slug = context.read<TenantProvider>().activeSlug;
    if (slug == null || _booking == null) return;

    final submitted = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => SubmitReviewSheet(
        tenantSlug: slug,
        bookingId: _booking!.id,
        vehicleName: _booking!.vehicle?.name ?? 'Vehicle',
      ),
    );

    if (submitted == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Thank you! Your review has been posted.')),
      );
    }
  }

  Future<void> _recordManualPayment() async {
    final tenantProvider = context.read<TenantProvider>();
    final slug = tenantProvider.activeSlug;
    if (slug == null || _booking == null) return;

    final refController = TextEditingController();
    String method = 'Bank Transfer';

    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: const Text('Record Payment Reference'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'Online card processing is not enabled. Submit a manual payment reference for staff verification.',
                style: TextStyle(fontSize: 12.5, color: AppColors.textSecondary),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: method,
                decoration: const InputDecoration(labelText: 'Payment Method'),
                items: const [
                  DropdownMenuItem(value: 'Cash', child: Text('Cash')),
                  DropdownMenuItem(
                      value: 'Bank Transfer', child: Text('Bank Transfer')),
                  DropdownMenuItem(
                      value: 'Card Terminal', child: Text('Card Terminal')),
                  DropdownMenuItem(
                      value: 'Mobile Wallet', child: Text('Mobile Wallet')),
                ],
                onChanged: (v) {
                  if (v != null) setLocal(() => method = v);
                },
              ),
              const SizedBox(height: 12),
              TextField(
                controller: refController,
                decoration: const InputDecoration(
                  labelText: 'Transaction Reference (Optional)',
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () => Navigator.of(ctx).pop(true),
              child: const Text('Submit Pending Record'),
            ),
          ],
        ),
      ),
    );

    if (submitted != true || !mounted) return;
    final payment = await context.read<PaymentProvider>().recordPendingPayment(
          slug,
          bookingId: _booking!.id,
          amount: _booking!.totalAmount,
          currency: tenantProvider.settings.currency,
          paymentMethod: method,
          transactionReference: refController.text,
        );

    if (!mounted) return;
    if (payment != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('Pending payment record submitted for verification.')),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            context.read<PaymentProvider>().error ??
                'Unable to record payment.',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final tenantProvider = context.watch<TenantProvider>();
    final currency = tenantProvider.settings.currency;

    if (_loading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Booking Details')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    if (_error != null || _booking == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Booking Details')),
        body: ErrorStateView(
          message: _error ?? 'Booking not found',
          onRetry: _load,
        ),
      );
    }

    final b = _booking!;

    return Scaffold(
      appBar: AppBar(title: Text(b.bookingCode)),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(18),
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          b.bookingCode,
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        StatusBadge(status: b.status),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      tenantProvider.activeTenant?.name ?? 'Rental Business',
                      style: const TextStyle(
                        fontSize: 13.5,
                        color: AppColors.primary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const Divider(height: 24),
                    _DetailRow('Vehicle', b.vehicle?.name ?? '-'),
                    _DetailRow('Pickup', Formatters.dateTime(b.pickupDate)),
                    _DetailRow('Return', Formatters.dateTime(b.returnDate)),
                    _DetailRow('Duration', '${b.rentalDays} day(s)'),
                    _DetailRow(
                      'Daily Rate',
                      Formatters.currency(b.dailyRate, currency: currency),
                    ),
                    _DetailRow(
                      'Total Amount',
                      Formatters.currency(b.totalAmount, currency: currency),
                      bold: true,
                    ),
                    if (b.branch != null)
                      _DetailRow('Branch', b.branch!.name),
                    if (b.notes.isNotEmpty) _DetailRow('Notes', b.notes),
                    if (b.rejectionReason.isNotEmpty)
                      _DetailRow('Rejection Reason', b.rejectionReason),
                    if (b.cancellationReason.isNotEmpty)
                      _DetailRow('Cancellation Reason', b.cancellationReason),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 18),
            if (b.status == 'Pending' || b.status == 'Confirmed') ...[
              OutlinedButton.icon(
                onPressed: _recordManualPayment,
                icon: const Icon(Icons.receipt_long_outlined),
                label: const Text('Submit Manual Payment Reference'),
              ),
              const SizedBox(height: 12),
            ],
            if (b.canReview) ...[
              ElevatedButton.icon(
                onPressed: _openReviewSheet,
                icon: const Icon(Icons.star_rate_rounded),
                label: const Text('Write a Review'),
              ),
              const SizedBox(height: 12),
            ],
            if (b.canCancel)
              OutlinedButton.icon(
                onPressed: _cancelBooking,
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.error,
                  side: const BorderSide(color: AppColors.error),
                ),
                icon: const Icon(Icons.cancel_outlined),
                label: const Text('Cancel Booking'),
              ),
          ],
        ),
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  final String label;
  final String value;
  final bool bold;

  const _DetailRow(this.label, this.value, {this.bold = false});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: const TextStyle(
              fontSize: 13.5,
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.right,
              style: TextStyle(
                fontSize: bold ? 16 : 13.5,
                fontWeight: bold ? FontWeight.w800 : FontWeight.w600,
                color: bold ? AppColors.primary : AppColors.textPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

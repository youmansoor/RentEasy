import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';

class StatusBadge extends StatelessWidget {
  final String status;

  const StatusBadge({super.key, required this.status});

  @override
  Widget build(BuildContext context) {
    final style = _resolveStyle(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: style.bg,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: style.fg.withValues(alpha: 0.25)),
      ),
      child: Text(
        status,
        style: TextStyle(
          color: style.fg,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }

  ({Color bg, Color fg}) _resolveStyle(String value) {
    switch (value) {
      case 'Confirmed':
      case 'Paid':
      case 'Active':
      case 'Available':
      case 'Published':
        return (
          bg: AppColors.success.withValues(alpha: 0.12),
          fg: AppColors.success,
        );
      case 'Pending':
        return (
          bg: AppColors.warning.withValues(alpha: 0.12),
          fg: AppColors.warning,
        );
      case 'Completed':
      case 'Refunded':
        return (
          bg: AppColors.info.withValues(alpha: 0.12),
          fg: AppColors.info,
        );
      case 'Rejected':
      case 'Cancelled':
      case 'Unpaid':
      case 'Suspended':
      case 'Unavailable':
        return (
          bg: AppColors.error.withValues(alpha: 0.12),
          fg: AppColors.error,
        );
      default:
        return (
          bg: AppColors.textMuted.withValues(alpha: 0.12),
          fg: AppColors.textSecondary,
        );
    }
  }
}

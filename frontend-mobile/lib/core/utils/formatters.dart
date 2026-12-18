import 'package:intl/intl.dart';

class Formatters {
  static String currency(num? amount, {String currency = 'USD'}) {
    final value = (amount ?? 0).toDouble();
    try {
      final format = NumberFormat.simpleCurrency(name: currency);
      return format.format(value);
    } catch (_) {
      return '$currency ${value.toStringAsFixed(2)}';
    }
  }

  static String date(DateTime? dt) {
    if (dt == null) return '-';
    return DateFormat('MMM dd, yyyy').format(dt.toLocal());
  }

  static String dateTime(DateTime? dt) {
    if (dt == null) return '-';
    return DateFormat('MMM dd, yyyy • hh:mm a').format(dt.toLocal());
  }

  static int calculateRentalDays(DateTime pickup, DateTime returnDate) {
    final diffMs = returnDate.difference(pickup).inMilliseconds;
    if (diffMs <= 0) return 0;
    const msPerDay = 1000 * 60 * 60 * 24;
    final days = (diffMs / msPerDay).ceil();
    return days < 1 ? 1 : days;
  }
}

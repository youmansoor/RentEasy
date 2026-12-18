class ApiConstants {
  static const String health = '/health';

  // Auth
  static const String register = '/auth/register';
  static const String login = '/auth/login';
  static const String me = '/auth/me';
  static const String changePassword = '/auth/change-password';

  // Tenants
  static String tenantPublic(String slug) => '/tenants/$slug/public';
  static String tenantJoin(String slug) => '/tenants/$slug/join';

  // Categories & Branches
  static String categories(String slug) => '/tenants/$slug/categories';
  static String branches(String slug) => '/tenants/$slug/branches';

  // Vehicles
  static String vehicles(String slug) => '/tenants/$slug/vehicles';
  static String vehicleDetails(String slug, String vehicleId) =>
      '/tenants/$slug/vehicles/$vehicleId';
  static String vehicleReviews(String slug, String vehicleId) =>
      '/tenants/$slug/vehicles/$vehicleId/reviews';

  // Bookings
  static String bookings(String slug) => '/tenants/$slug/bookings';
  static String myBookings(String slug) => '/tenants/$slug/bookings/my';
  static String bookingDetails(String slug, String bookingId) =>
      '/tenants/$slug/bookings/$bookingId';
  static String cancelBooking(String slug, String bookingId) =>
      '/tenants/$slug/bookings/$bookingId/cancel';

  // Payments
  static String payments(String slug) => '/tenants/$slug/payments';
  static String myPayments(String slug) => '/tenants/$slug/payments/my';
  static String paymentDetails(String slug, String paymentId) =>
      '/tenants/$slug/payments/$paymentId';

  // Reviews
  static String reviews(String slug) => '/tenants/$slug/reviews';
  static String reviewDetails(String slug, String reviewId) =>
      '/tenants/$slug/reviews/$reviewId';
}

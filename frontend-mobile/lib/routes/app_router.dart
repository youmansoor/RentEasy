import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../models/vehicle_model.dart';
import '../screens/authentication/login_screen.dart';
import '../screens/authentication/register_screen.dart';
import '../screens/booking/booking_detail_screen.dart';
import '../screens/booking/create_booking_screen.dart';
import '../screens/booking/my_bookings_screen.dart';
import '../screens/home/home_screen.dart';
import '../screens/onboarding/onboarding_screen.dart';
import '../screens/payments/payments_screen.dart';
import '../screens/profile/profile_screen.dart';
import '../screens/splash/splash_screen.dart';
import '../screens/tenant_discovery/tenant_discovery_screen.dart';
import '../screens/vehicles/vehicle_detail_screen.dart';
import '../screens/vehicles/vehicle_explore_screen.dart';
import '../widgets/navigation/main_shell.dart';

class AppRouter {
  static final GlobalKey<NavigatorState> rootNavigatorKey =
      GlobalKey<NavigatorState>();

  static GoRouter createRouter() {
    return GoRouter(
      navigatorKey: rootNavigatorKey,
      initialLocation: '/',
      routes: [
        GoRoute(
          path: '/',
          builder: (_, __) => const SplashScreen(),
        ),
        GoRoute(
          path: '/onboarding',
          builder: (_, __) => const OnboardingScreen(),
        ),
        GoRoute(
          path: '/discover',
          builder: (_, __) => const TenantDiscoveryScreen(),
        ),
        GoRoute(
          path: '/login',
          builder: (_, __) => const LoginScreen(),
        ),
        GoRoute(
          path: '/register',
          builder: (_, __) => const RegisterScreen(),
        ),
        GoRoute(
          path: '/vehicles/:vehicleId',
          builder: (_, state) => VehicleDetailScreen(
            vehicleId: state.pathParameters['vehicleId'] ?? '',
          ),
        ),
        GoRoute(
          path: '/book/:vehicleId',
          builder: (_, state) => CreateBookingScreen(
            vehicleId: state.pathParameters['vehicleId'] ?? '',
            initialVehicle: state.extra is VehicleModel
                ? state.extra as VehicleModel
                : null,
          ),
        ),
        GoRoute(
          path: '/bookings/:bookingId',
          builder: (_, state) => BookingDetailScreen(
            bookingId: state.pathParameters['bookingId'] ?? '',
          ),
        ),
        StatefulShellRoute.indexedStack(
          builder: (_, __, navigationShell) =>
              MainShell(navigationShell: navigationShell),
          branches: [
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/home',
                  builder: (_, __) => const HomeScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/explore',
                  builder: (_, __) => const VehicleExploreScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/bookings',
                  builder: (_, __) => const MyBookingsScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/payments',
                  builder: (_, __) => const PaymentsScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/profile',
                  builder: (_, __) => const ProfileScreen(),
                ),
              ],
            ),
          ],
        ),
      ],
    );
  }
}

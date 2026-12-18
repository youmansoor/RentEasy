import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../core/storage/preferences_service.dart';
import '../../providers/auth_provider.dart';
import '../../providers/tenant_provider.dart';
import '../../providers/vehicle_provider.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _bootstrap();
    });
  }

  Future<void> _bootstrap() async {
    final prefs = context.read<PreferencesService>();
    final authProvider = context.read<AuthProvider>();
    final tenantProvider = context.read<TenantProvider>();
    final vehicleProvider = context.read<VehicleProvider>();

    await Future.wait([
      authProvider.restoreSession(),
      tenantProvider.restoreSavedTenant(),
      Future.delayed(const Duration(milliseconds: 800)),
    ]);

    if (!mounted) return;

    final onboardingDone = await prefs.isOnboardingCompleted();
    if (!mounted) return;

    if (!onboardingDone) {
      context.go('/onboarding');
      return;
    }

    if (tenantProvider.hasActiveTenant && tenantProvider.activeSlug != null) {
      // Preload fleet for restored tenant
      vehicleProvider.initializeForTenant(tenantProvider.activeSlug!);
      context.go('/home');
    } else {
      context.go('/discover');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color(0xFF121923),
              Color(0xFF202A36),
            ],
          ),
        ),
        child: SafeArea(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 84,
                height: 84,
                decoration: BoxDecoration(
                  color: const Color(0xFFC5F36A),
                  borderRadius: BorderRadius.circular(24),
                ),
                child: const Icon(
                  Icons.directions_car_filled_rounded,
                  size: 46,
                  color: Color(0xFF121923),
                ),
              ),
              const SizedBox(height: 20),
              const Text(
                'RentEasy',
                style: TextStyle(
                  fontSize: 32,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                  letterSpacing: -0.5,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Multi-Tenant Vehicle Rental Platform',
                style: TextStyle(
                  fontSize: 14,
                  color: Colors.white.withValues(alpha: 0.8),
                ),
              ),
              const SizedBox(height: 40),
              const SizedBox(
                width: 28,
                height: 28,
                child: CircularProgressIndicator(
                  strokeWidth: 2.5,
                  color: Colors.white,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

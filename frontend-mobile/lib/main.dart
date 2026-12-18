import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';

import 'core/config/app_config.dart';
import 'core/network/api_client.dart';
import 'core/storage/preferences_service.dart';
import 'core/storage/secure_storage_service.dart';
import 'core/theme/app_theme.dart';
import 'providers/auth_provider.dart';
import 'providers/booking_provider.dart';
import 'providers/payment_provider.dart';
import 'providers/tenant_provider.dart';
import 'providers/vehicle_provider.dart';
import 'routes/app_router.dart';
import 'services/auth_service.dart';
import 'services/booking_service.dart';
import 'services/branch_service.dart';
import 'services/category_service.dart';
import 'services/payment_service.dart';
import 'services/review_service.dart';
import 'services/tenant_service.dart';
import 'services/vehicle_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final preferencesService = PreferencesService();
  final customBaseUrl = await preferencesService.getCustomApiBaseUrl();
  if (customBaseUrl != null && customBaseUrl.isNotEmpty) {
    AppConfig.setCustomBaseUrl(customBaseUrl);
  }

  final secureStorage = SecureStorageService();
  final apiClient = ApiClient(secureStorage: secureStorage);

  final authService = AuthService(apiClient);
  final tenantService = TenantService(apiClient);
  final categoryService = CategoryService(apiClient);
  final branchService = BranchService(apiClient);
  final vehicleService = VehicleService(apiClient);
  final bookingService = BookingService(apiClient);
  final paymentService = PaymentService(apiClient);
  final reviewService = ReviewService(apiClient);

  final authProvider = AuthProvider(
    authService: authService,
    secureStorage: secureStorage,
    preferences: preferencesService,
  );
  apiClient.setOnUnauthorized(() {
    authProvider.handleUnauthorized();
  });

  runApp(
    RentEasyApp(
      preferencesService: preferencesService,
      secureStorage: secureStorage,
      apiClient: apiClient,
      authProvider: authProvider,
      tenantService: tenantService,
      categoryService: categoryService,
      branchService: branchService,
      vehicleService: vehicleService,
      bookingService: bookingService,
      paymentService: paymentService,
      reviewService: reviewService,
    ),
  );
}

class RentEasyApp extends StatefulWidget {
  final PreferencesService preferencesService;
  final SecureStorageService secureStorage;
  final ApiClient apiClient;
  final AuthProvider authProvider;
  final TenantService tenantService;
  final CategoryService categoryService;
  final BranchService branchService;
  final VehicleService vehicleService;
  final BookingService bookingService;
  final PaymentService paymentService;
  final ReviewService reviewService;

  const RentEasyApp({
    super.key,
    required this.preferencesService,
    required this.secureStorage,
    required this.apiClient,
    required this.authProvider,
    required this.tenantService,
    required this.categoryService,
    required this.branchService,
    required this.vehicleService,
    required this.bookingService,
    required this.paymentService,
    required this.reviewService,
  });

  @override
  State<RentEasyApp> createState() => _RentEasyAppState();
}

class _RentEasyAppState extends State<RentEasyApp> {
  late final GoRouter _router = AppRouter.createRouter();

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<PreferencesService>.value(value: widget.preferencesService),
        Provider<SecureStorageService>.value(value: widget.secureStorage),
        Provider<ApiClient>.value(value: widget.apiClient),
        Provider<ReviewService>.value(value: widget.reviewService),
        ChangeNotifierProvider<AuthProvider>.value(value: widget.authProvider),
        ChangeNotifierProvider<TenantProvider>(
          create: (_) => TenantProvider(
            tenantService: widget.tenantService,
            preferences: widget.preferencesService,
            apiClient: widget.apiClient,
          ),
        ),
        ChangeNotifierProvider<VehicleProvider>(
          create: (_) => VehicleProvider(
            vehicleService: widget.vehicleService,
            categoryService: widget.categoryService,
            branchService: widget.branchService,
          ),
        ),
        ChangeNotifierProvider<BookingProvider>(
          create: (_) => BookingProvider(widget.bookingService),
        ),
        ChangeNotifierProvider<PaymentProvider>(
          create: (_) => PaymentProvider(widget.paymentService),
        ),
      ],
      child: MaterialApp.router(
        title: AppConfig.appName,
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme().copyWith(
          textTheme: GoogleFonts.interTextTheme(
            AppTheme.lightTheme().textTheme,
          ),
        ),
        routerConfig: _router,
        localizationsDelegates: const [
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        supportedLocales: const [
          Locale('en'),
        ],
      ),
    );
  }
}

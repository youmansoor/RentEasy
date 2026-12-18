import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../../core/config/app_config.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/slug_parser.dart';
import '../../core/storage/preferences_service.dart';
import '../../models/tenant_model.dart';
import '../../providers/auth_provider.dart';
import '../../providers/tenant_provider.dart';
import '../../widgets/common/tenant_logo.dart';
import '../../widgets/common/tenant_switcher.dart';

class TenantDiscoveryScreen extends StatefulWidget {
  const TenantDiscoveryScreen({super.key});

  @override
  State<TenantDiscoveryScreen> createState() => _TenantDiscoveryScreenState();
}

class _TenantDiscoveryScreenState extends State<TenantDiscoveryScreen> {
  final _inputController = TextEditingController();
  TenantPublicPayload? _resolvedTenant;
  String? _searchError;
  bool _searching = false;

  @override
  void dispose() {
    _inputController.dispose();
    super.dispose();
  }

  void _showServerSettings(BuildContext context) {
    final prefs = context.read<PreferencesService>();
    final urlController =
        TextEditingController(text: AppConfig.apiBaseUrl);

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(ctx).viewInsets.bottom,
        ),
        child: Container(
          padding: const EdgeInsets.fromLTRB(24, 20, 24, 36),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: AppColors.primarySoft,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.dns_rounded,
                        color: AppColors.primary, size: 18),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'API Server URL',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          'Configure the backend server address',
                          style: TextStyle(
                            fontSize: 12,
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              TextField(
                controller: urlController,
                keyboardType: TextInputType.url,
                autocorrect: false,
                decoration: const InputDecoration(
                  labelText: 'Base URL',
                  hintText: 'http://localhost:5000/api/v1',
                  prefixIcon: Icon(Icons.link_rounded),
                ),
              ),
              const SizedBox(height: 10),
              // Quick presets
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: [
                  _UrlPreset(
                    label: 'localhost',
                    url: 'http://localhost:5000/api/v1',
                    controller: urlController,
                  ),
                  _UrlPreset(
                    label: 'Android emulator',
                    url: 'http://10.0.2.2:5000/api/v1',
                    controller: urlController,
                  ),
                ],
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () async {
                        final nav = Navigator.of(ctx);
                        final messenger = ScaffoldMessenger.of(context);
                        await prefs.setCustomApiBaseUrl(null);
                        AppConfig.setCustomBaseUrl('');
                        urlController.text = AppConfig.apiBaseUrl;
                        if (ctx.mounted) nav.pop();
                        messenger.showSnackBar(
                          const SnackBar(
                              content: Text('Reset to default server URL')),
                        );
                      },
                      child: const Text('Reset'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton(
                      onPressed: () async {
                        final url = urlController.text.trim();
                        if (url.isEmpty) return;
                        final nav = Navigator.of(ctx);
                        final messenger = ScaffoldMessenger.of(context);
                        await prefs.setCustomApiBaseUrl(url);
                        AppConfig.setCustomBaseUrl(url);
                        if (ctx.mounted) nav.pop();
                        messenger.showSnackBar(
                          SnackBar(content: Text('Server URL updated: $url')),
                        );
                      },
                      child: const Text('Save & Apply'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _lookupBusiness() async {
    final slug = SlugParser.extractSlug(_inputController.text);
    if (slug == null) {
      setState(() {
        _searchError =
            'Enter a valid business slug (e.g. abc-rent-a-car) or a shared RentEasy link.';
        _resolvedTenant = null;
      });
      return;
    }

    setState(() {
      _searching = true;
      _searchError = null;
      _resolvedTenant = null;
    });

    final tenantProvider = context.read<TenantProvider>();
    final result = await tenantProvider.lookupTenantBySlug(slug);

    if (!mounted) return;
    setState(() {
      _searching = false;
      _resolvedTenant = result;
      _searchError = result == null
          ? (tenantProvider.error ?? 'No active rental business found.')
          : null;
    });
  }

  Future<void> _openStorefront(String slug) async {
    final ok = await TenantSessionCoordinator.switchTenant(context, slug);
    if (!mounted) return;
    if (ok) {
      context.go('/home');
    } else {
      final err = context.read<TenantProvider>().error ??
          'Unable to open this rental business.';
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err)));
    }
  }

  void _showQrModal(TenantModel tenant) {
    final deepLink = 'renteasy://t/${tenant.slug}';
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(tenant.name),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            QrImageView(
              data: deepLink,
              size: 190,
              backgroundColor: Colors.white,
            ),
            const SizedBox(height: 12),
            Text(
              'Slug: ${tenant.slug}',
              style: const TextStyle(fontWeight: FontWeight.w600),
            ),
            if (tenant.businessCode.isNotEmpty)
              Text(
                'Code: ${tenant.businessCode}',
                style: const TextStyle(
                  fontSize: 12,
                  color: AppColors.textSecondary,
                ),
              ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authProvider = context.watch<AuthProvider>();
    final tenantProvider = context.watch<TenantProvider>();

    final memberships = authProvider.activeTenantMemberships;
    final recent = tenantProvider.recentTenants;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Discover Rental Businesses'),
        actions: [
          IconButton(
            icon: const Icon(Icons.dns_rounded),
            tooltip: 'Server Settings',
            onPressed: () => _showServerSettings(context),
          ),
          if (!authProvider.isAuthenticated)
            TextButton(
              onPressed: () => context.push('/login'),
              child: const Text('Sign In'),
            )
          else
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: Chip(
                avatar: const Icon(Icons.person_rounded, size: 16),
                label: Text(
                  authProvider.user!.fullName.split(' ').first,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF121923), Color(0xFF202A36)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Find a Rental Storefront',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Enter a business slug, paste a shared RentEasy link, or paste a scanned QR payload.',
                  style: TextStyle(
                    fontSize: 13.5,
                    color: Colors.white.withValues(alpha: 0.85),
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: _inputController,
                  textInputAction: TextInputAction.search,
                  onSubmitted: (_) => _lookupBusiness(),
                  decoration: InputDecoration(
                    hintText: 'e.g. abc-rent-a-car or renteasy://t/...',
                    filled: true,
                    fillColor: Colors.white,
                    prefixIcon: const Icon(Icons.search_rounded),
                    suffixIcon: _inputController.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear_rounded),
                            onPressed: () {
                              _inputController.clear();
                              setState(() {
                                _resolvedTenant = null;
                                _searchError = null;
                              });
                            },
                          )
                        : null,
                  ),
                  onChanged: (_) => setState(() {}),
                ),
                const SizedBox(height: 12),
                ElevatedButton(
                  onPressed: _searching ? null : _lookupBusiness,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.voltAccent,
                    foregroundColor: AppColors.brandDark,
                  ),
                  child: _searching
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Text('Find Business'),
                ),
              ],
            ),
          ),
          if (_searchError != null) ...[
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.error.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(12),
                border:
                    Border.all(color: AppColors.error.withValues(alpha: 0.3)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.error_outline_rounded,
                      color: AppColors.error),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      _searchError!,
                      style: const TextStyle(
                        color: AppColors.error,
                        fontSize: 13.5,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (_resolvedTenant != null) ...[
            const SizedBox(height: 18),
            _ResolvedTenantCard(
              payload: _resolvedTenant!,
              onOpen: () => _openStorefront(_resolvedTenant!.tenant.slug),
              onShowQr: () => _showQrModal(_resolvedTenant!.tenant),
            ),
          ],
          if (memberships.isNotEmpty) ...[
            const SizedBox(height: 26),
            const Text(
              'Your Authorized Businesses',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 10),
            ...memberships.map((m) {
              final t = m.tenant;
              if (t == null) return const SizedBox.shrink();
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: ListTile(
                    contentPadding:
                        const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                    leading: TenantLogo(logoUrl: t.logoUrl),
                    title: Text(
                      t.name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text('Role: ${m.role} • /${t.slug}'),
                    trailing: FilledButton(
                      onPressed: () => _openStorefront(t.slug),
                      child: const Text('Open'),
                    ),
                  ),
                ),
              );
            }),
          ],
          if (recent.isNotEmpty) ...[
            const SizedBox(height: 24),
            const Text(
              'Recently Visited',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 10),
            ...recent.map(
              (t) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: ListTile(
                    contentPadding:
                        const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                    leading: TenantLogo(logoUrl: t.logoUrl),
                    title: Text(
                      t.name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      t.locationLabel.isNotEmpty
                          ? '${t.locationLabel} • /${t.slug}'
                          : '/${t.slug}',
                    ),
                    trailing: const Icon(Icons.arrow_forward_ios_rounded,
                        size: 16),
                    onTap: () => _openStorefront(t.slug),
                  ),
                ),
              ),
            ),
          ],
          if (!authProvider.isAuthenticated) ...[
            const SizedBox(height: 28),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Already have a RentEasy account?',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'Sign in to see all rental businesses you belong to and manage your bookings.',
                      style: TextStyle(
                        fontSize: 13,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () => context.push('/login'),
                            child: const Text('Sign In'),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: ElevatedButton(
                            onPressed: () => context.push('/register'),
                            child: const Text('Register'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _ResolvedTenantCard extends StatelessWidget {
  final TenantPublicPayload payload;
  final VoidCallback onOpen;
  final VoidCallback onShowQr;

  const _ResolvedTenantCard({
    required this.payload,
    required this.onOpen,
    required this.onShowQr,
  });

  @override
  Widget build(BuildContext context) {
    final tenant = payload.tenant;
    final settings = payload.settings;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                TenantLogo(logoUrl: tenant.logoUrl, size: 52),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        tenant.name,
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        tenant.locationLabel.isNotEmpty
                            ? tenant.locationLabel
                            : '/${tenant.slug}',
                        style: const TextStyle(
                          fontSize: 13,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: onShowQr,
                  icon: const Icon(Icons.qr_code_2_rounded),
                  tooltip: 'Business QR Code',
                ),
              ],
            ),
            if (tenant.description.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(
                tenant.description,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 13.5,
                  color: AppColors.textSecondary,
                ),
              ),
            ],
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                Chip(label: Text('Currency: ${settings.currency}')),
                Chip(
                  label: Text(
                    'Min ${settings.minRentalDays}d • Max ${settings.maxRentalDays}d',
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            ElevatedButton.icon(
              onPressed: onOpen,
              icon: const Icon(Icons.storefront_rounded),
              label: const Text('Open Storefront'),
            ),
          ],
        ),
      ),
    );
  }
}

// ── URL preset chip ─────────────────────────────────────────────────────────
class _UrlPreset extends StatelessWidget {
  final String label;
  final String url;
  final TextEditingController controller;

  const _UrlPreset({
    required this.label,
    required this.url,
    required this.controller,
  });

  @override
  Widget build(BuildContext context) {
    return ActionChip(
      label: Text(label),
      avatar: const Icon(Icons.computer_rounded, size: 14),
      onPressed: () => controller.text = url,
    );
  }
}

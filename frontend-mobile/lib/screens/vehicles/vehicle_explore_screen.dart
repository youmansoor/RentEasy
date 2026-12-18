import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../providers/tenant_provider.dart';
import '../../providers/vehicle_provider.dart';
import '../../services/vehicle_service.dart';
import '../../widgets/common/empty_state_view.dart';
import '../../widgets/vehicle/vehicle_card.dart';

class VehicleExploreScreen extends StatefulWidget {
  const VehicleExploreScreen({super.key});

  @override
  State<VehicleExploreScreen> createState() => _VehicleExploreScreenState();
}

class _VehicleExploreScreenState extends State<VehicleExploreScreen> {
  final _searchController = TextEditingController();
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final vp = context.read<VehicleProvider>();
      _searchController.text = vp.filters.search;
      final slug = context.read<TenantProvider>().activeSlug;
      if (slug != null && vp.loadedTenantSlug != slug) {
        vp.initializeForTenant(slug);
      }
    });
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
        _scrollController.position.maxScrollExtent - 250) {
      final slug = context.read<TenantProvider>().activeSlug;
      if (slug != null) {
        context.read<VehicleProvider>().loadMore(slug);
      }
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _applySearch() {
    final slug = context.read<TenantProvider>().activeSlug;
    if (slug == null) return;
    final vp = context.read<VehicleProvider>();
    vp.loadVehicles(
      slug,
      newFilters: vp.filters.copyWith(search: _searchController.text),
    );
  }

  void _openFilterSheet() {
    final slug = context.read<TenantProvider>().activeSlug;
    if (slug == null) return;
    final vp = context.read<VehicleProvider>();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => _FilterBottomSheet(
        initialFilters: vp.filters,
        categories: vp.categories,
        branches: vp.branches,
        onApply: (updated) {
          vp.loadVehicles(slug, newFilters: updated);
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final tenantProvider = context.watch<TenantProvider>();
    final vehicleProvider = context.watch<VehicleProvider>();
    final tenant = tenantProvider.activeTenant;

    if (tenant == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Explore Vehicles')),
        body: EmptyStateView(
          icon: Icons.storefront_rounded,
          title: 'No Business Selected',
          subtitle: 'Select a rental business to browse vehicles.',
          actionLabel: 'Discover Businesses',
          onAction: () => context.go('/discover'),
        ),
      );
    }

    final currency = tenantProvider.settings.currency;
    final filters = vehicleProvider.filters;

    return Scaffold(
      appBar: AppBar(
        title: Text('${tenant.name} Fleet'),
        actions: [
          IconButton(
            icon: const Icon(Icons.tune_rounded),
            tooltip: 'Filter & Sort',
            onPressed: _openFilterSheet,
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              controller: _searchController,
              textInputAction: TextInputAction.search,
              onSubmitted: (_) => _applySearch(),
              decoration: InputDecoration(
                hintText: 'Search name, brand, model...',
                prefixIcon: const Icon(Icons.search_rounded),
                suffixIcon: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (_searchController.text.isNotEmpty)
                      IconButton(
                        icon: const Icon(Icons.clear_rounded),
                        onPressed: () {
                          _searchController.clear();
                          _applySearch();
                        },
                      ),
                    IconButton(
                      icon: const Icon(Icons.tune_rounded),
                      onPressed: _openFilterSheet,
                    ),
                  ],
                ),
              ),
              onChanged: (_) => setState(() {}),
            ),
          ),

          // Quick category & availability chips
          SizedBox(
            height: 44,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                FilterChip(
                  label: const Text('Available Only'),
                  selected: filters.availableOnly,
                  onSelected: (selected) {
                    vehicleProvider.loadVehicles(
                      tenant.slug,
                      newFilters: filters.copyWith(availableOnly: selected),
                    );
                  },
                ),
                const SizedBox(width: 8),
                ChoiceChip(
                  label: const Text('All'),
                  selected: filters.categoryId == null,
                  onSelected: (_) {
                    vehicleProvider.loadVehicles(
                      tenant.slug,
                      newFilters: filters.copyWith(clearCategory: true),
                    );
                  },
                ),
                ...vehicleProvider.categories.map(
                  (cat) => Padding(
                    padding: const EdgeInsets.only(left: 8),
                    child: ChoiceChip(
                      label: Text(cat.name),
                      selected: filters.categoryId == cat.id,
                      onSelected: (_) {
                        vehicleProvider.loadVehicles(
                          tenant.slug,
                          newFilters: filters.copyWith(categoryId: cat.id),
                        );
                      },
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 6),

          Expanded(
            child: RefreshIndicator(
              onRefresh: () =>
                  vehicleProvider.loadVehicles(tenant.slug, refresh: true),
              child: _buildBody(vehicleProvider, tenant.slug, currency),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBody(
    VehicleProvider vp,
    String tenantSlug,
    String currency,
  ) {
    if (vp.isLoading && vp.vehicles.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    if (vp.error != null && vp.vehicles.isEmpty) {
      return ErrorStateView(
        message: vp.error!,
        onRetry: () => vp.loadVehicles(tenantSlug, refresh: true),
      );
    }

    if (vp.vehicles.isEmpty) {
      return EmptyStateView(
        icon: Icons.directions_car_outlined,
        title: 'No Matching Vehicles',
        subtitle: 'Try adjusting your search or filter criteria.',
        actionLabel: 'Reset Filters',
        onAction: () {
          _searchController.clear();
          vp.loadVehicles(tenantSlug, newFilters: const VehicleFilterParams());
        },
      );
    }

    return ListView.separated(
      controller: _scrollController,
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      itemCount: vp.vehicles.length + (vp.isLoadingMore ? 1 : 0),
      separatorBuilder: (_, __) => const SizedBox(height: 14),
      itemBuilder: (context, index) {
        if (index >= vp.vehicles.length) {
          return const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Center(child: CircularProgressIndicator()),
          );
        }
        final vehicle = vp.vehicles[index];
        return VehicleCard(
          vehicle: vehicle,
          currency: currency,
          onTap: () => context.push('/vehicles/${vehicle.id}'),
        );
      },
    );
  }
}

class _FilterBottomSheet extends StatefulWidget {
  final VehicleFilterParams initialFilters;
  final List categories;
  final List branches;
  final ValueChanged<VehicleFilterParams> onApply;

  const _FilterBottomSheet({
    required this.initialFilters,
    required this.categories,
    required this.branches,
    required this.onApply,
  });

  @override
  State<_FilterBottomSheet> createState() => _FilterBottomSheetState();
}

class _FilterBottomSheetState extends State<_FilterBottomSheet> {
  late String? _transmission;
  late String? _fuelType;
  late String? _branchId;
  late String _sortBy;
  late String _sortOrder;
  late bool _availableOnly;
  final _minPriceController = TextEditingController();
  final _maxPriceController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _transmission = widget.initialFilters.transmission;
    _fuelType = widget.initialFilters.fuelType;
    _branchId = widget.initialFilters.branchId;
    _sortBy = widget.initialFilters.sortBy;
    _sortOrder = widget.initialFilters.sortOrder;
    _availableOnly = widget.initialFilters.availableOnly;
    if (widget.initialFilters.minPrice != null) {
      _minPriceController.text = widget.initialFilters.minPrice.toString();
    }
    if (widget.initialFilters.maxPrice != null) {
      _maxPriceController.text = widget.initialFilters.maxPrice.toString();
    }
  }

  @override
  void dispose() {
    _minPriceController.dispose();
    _maxPriceController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          16,
          20,
          MediaQuery.of(context).viewInsets.bottom + 20,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Filter & Sort Vehicles',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                  ),
                  TextButton(
                    onPressed: () {
                      Navigator.of(context).pop();
                      widget.onApply(const VehicleFilterParams());
                    },
                    child: const Text('Reset All'),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Text('Sort By',
                  style: TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  ChoiceChip(
                    label: const Text('Newest'),
                    selected: _sortBy == 'createdAt' && _sortOrder == 'desc',
                    onSelected: (_) => setState(() {
                      _sortBy = 'createdAt';
                      _sortOrder = 'desc';
                    }),
                  ),
                  ChoiceChip(
                    label: const Text('Price: Low to High'),
                    selected: _sortBy == 'dailyPrice' && _sortOrder == 'asc',
                    onSelected: (_) => setState(() {
                      _sortBy = 'dailyPrice';
                      _sortOrder = 'asc';
                    }),
                  ),
                  ChoiceChip(
                    label: const Text('Price: High to Low'),
                    selected: _sortBy == 'dailyPrice' && _sortOrder == 'desc',
                    onSelected: (_) => setState(() {
                      _sortBy = 'dailyPrice';
                      _sortOrder = 'desc';
                    }),
                  ),
                  ChoiceChip(
                    label: const Text('Top Rated'),
                    selected:
                        _sortBy == 'averageRating' && _sortOrder == 'desc',
                    onSelected: (_) => setState(() {
                      _sortBy = 'averageRating';
                      _sortOrder = 'desc';
                    }),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              const Text('Transmission',
                  style: TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                children: [null, 'Automatic', 'Manual']
                    .map(
                      (t) => ChoiceChip(
                        label: Text(t ?? 'Any'),
                        selected: _transmission == t,
                        onSelected: (_) => setState(() => _transmission = t),
                      ),
                    )
                    .toList(),
              ),
              const SizedBox(height: 16),
              const Text('Fuel Type',
                  style: TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: [
                  null,
                  'Petrol',
                  'Diesel',
                  'Electric',
                  'Hybrid',
                  'CNG',
                ]
                    .map(
                      (f) => ChoiceChip(
                        label: Text(f ?? 'Any'),
                        selected: _fuelType == f,
                        onSelected: (_) => setState(() => _fuelType = f),
                      ),
                    )
                    .toList(),
              ),
              if (widget.branches.isNotEmpty) ...[
                const SizedBox(height: 16),
                const Text('Branch',
                    style: TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 8),
                DropdownButtonFormField<String?>(
                  initialValue: _branchId,
                  decoration: const InputDecoration(hintText: 'All Branches'),
                  items: [
                    const DropdownMenuItem<String?>(
                      value: null,
                      child: Text('All Branches'),
                    ),
                    ...widget.branches.map(
                      (b) => DropdownMenuItem<String?>(
                        value: b.id,
                        child: Text(b.name),
                      ),
                    ),
                  ],
                  onChanged: (v) => setState(() => _branchId = v),
                ),
              ],
              const SizedBox(height: 16),
              const Text('Daily Price Range',
                  style: TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _minPriceController,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'Min Price'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: TextField(
                      controller: _maxPriceController,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'Max Price'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Show Available Only'),
                value: _availableOnly,
                onChanged: (v) => setState(() => _availableOnly = v),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () {
                  final minPrice =
                      double.tryParse(_minPriceController.text.trim());
                  final maxPrice =
                      double.tryParse(_maxPriceController.text.trim());
                  final updated = widget.initialFilters.copyWith(
                    transmission: _transmission,
                    clearTransmission: _transmission == null,
                    fuelType: _fuelType,
                    clearFuelType: _fuelType == null,
                    branchId: _branchId,
                    clearBranch: _branchId == null,
                    minPrice: minPrice,
                    clearMinPrice: minPrice == null,
                    maxPrice: maxPrice,
                    clearMaxPrice: maxPrice == null,
                    availableOnly: _availableOnly,
                    sortBy: _sortBy,
                    sortOrder: _sortOrder,
                  );
                  Navigator.of(context).pop();
                  widget.onApply(updated);
                },
                child: const Text('Apply Filters'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

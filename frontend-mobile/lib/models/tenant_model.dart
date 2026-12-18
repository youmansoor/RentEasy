class TenantModel {
  final String id;
  final String name;
  final String slug;
  final String businessCode;
  final String email;
  final String phone;
  final String address;
  final String city;
  final String country;
  final String description;
  final String logoUrl;
  final String status;

  const TenantModel({
    required this.id,
    required this.name,
    required this.slug,
    this.businessCode = '',
    this.email = '',
    this.phone = '',
    this.address = '',
    this.city = '',
    this.country = '',
    this.description = '',
    this.logoUrl = '',
    this.status = 'Active',
  });

  String get locationLabel =>
      [city, country].where((e) => e.trim().isNotEmpty).join(', ');

  factory TenantModel.fromJson(Map<String, dynamic> json) {
    return TenantModel(
      id: (json['id'] ?? json['_id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      slug: (json['slug'] ?? '').toString(),
      businessCode: (json['businessCode'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      phone: (json['phone'] ?? '').toString(),
      address: (json['address'] ?? '').toString(),
      city: (json['city'] ?? '').toString(),
      country: (json['country'] ?? '').toString(),
      description: (json['description'] ?? '').toString(),
      logoUrl: (json['logoUrl'] ?? '').toString(),
      status: (json['status'] ?? 'Active').toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'slug': slug,
        'businessCode': businessCode,
        'email': email,
        'phone': phone,
        'address': address,
        'city': city,
        'country': country,
        'description': description,
        'logoUrl': logoUrl,
        'status': status,
      };
}

class TenantSettingsModel {
  final String currency;
  final String timezone;
  final int minRentalDays;
  final int maxRentalDays;
  final String bookingTerms;

  const TenantSettingsModel({
    this.currency = 'USD',
    this.timezone = 'UTC',
    this.minRentalDays = 1,
    this.maxRentalDays = 90,
    this.bookingTerms = '',
  });

  factory TenantSettingsModel.fromJson(Map<String, dynamic> json) {
    return TenantSettingsModel(
      currency: (json['currency'] ?? 'USD').toString(),
      timezone: (json['timezone'] ?? 'UTC').toString(),
      minRentalDays: (json['minRentalDays'] as num?)?.toInt() ?? 1,
      maxRentalDays: (json['maxRentalDays'] as num?)?.toInt() ?? 90,
      bookingTerms: (json['bookingTerms'] ?? '').toString(),
    );
  }

  Map<String, dynamic> toJson() => {
        'currency': currency,
        'timezone': timezone,
        'minRentalDays': minRentalDays,
        'maxRentalDays': maxRentalDays,
        'bookingTerms': bookingTerms,
      };
}

class TenantPublicPayload {
  final TenantModel tenant;
  final TenantSettingsModel settings;

  const TenantPublicPayload({
    required this.tenant,
    required this.settings,
  });

  factory TenantPublicPayload.fromJson(Map<String, dynamic> json) {
    final tenantMap = json['tenant'] as Map<String, dynamic>? ?? {};
    final settingsMap = json['settings'] as Map<String, dynamic>? ?? {};
    return TenantPublicPayload(
      tenant: TenantModel.fromJson(tenantMap),
      settings: TenantSettingsModel.fromJson(settingsMap),
    );
  }

  Map<String, dynamic> toJson() => {
        'tenant': tenant.toJson(),
        'settings': settings.toJson(),
      };
}

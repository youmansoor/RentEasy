class UserModel {
  final String id;
  final String fullName;
  final String email;
  final String phone;
  final String avatarUrl;
  final bool isActive;
  final DateTime? lastLoginAt;
  final DateTime? createdAt;

  const UserModel({
    required this.id,
    required this.fullName,
    required this.email,
    this.phone = '',
    this.avatarUrl = '',
    this.isActive = true,
    this.lastLoginAt,
    this.createdAt,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: (json['id'] ?? json['_id'] ?? '').toString(),
      fullName: (json['fullName'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      phone: (json['phone'] ?? '').toString(),
      avatarUrl: (json['avatarUrl'] ?? '').toString(),
      isActive: json['isActive'] ?? true,
      lastLoginAt: json['lastLoginAt'] != null
          ? DateTime.tryParse(json['lastLoginAt'].toString())
          : null,
      createdAt: json['createdAt'] != null
          ? DateTime.tryParse(json['createdAt'].toString())
          : null,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'fullName': fullName,
        'email': email,
        'phone': phone,
        'avatarUrl': avatarUrl,
        'isActive': isActive,
      };
}

class TenantSummaryRef {
  final String id;
  final String name;
  final String slug;
  final String businessCode;
  final String status;
  final String logoUrl;

  const TenantSummaryRef({
    required this.id,
    required this.name,
    required this.slug,
    this.businessCode = '',
    this.status = 'Active',
    this.logoUrl = '',
  });

  factory TenantSummaryRef.fromJson(Map<String, dynamic> json) {
    return TenantSummaryRef(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      slug: (json['slug'] ?? '').toString(),
      businessCode: (json['businessCode'] ?? '').toString(),
      status: (json['status'] ?? 'Active').toString(),
      logoUrl: (json['logoUrl'] ?? '').toString(),
    );
  }
}

class TenantMembershipModel {
  final String id;
  final TenantSummaryRef? tenant;
  final String tenantIdRaw;
  final String userId;
  final String role;
  final String status;
  final DateTime? joinedAt;

  const TenantMembershipModel({
    required this.id,
    this.tenant,
    this.tenantIdRaw = '',
    required this.userId,
    required this.role,
    required this.status,
    this.joinedAt,
  });

  bool get isActive => status == 'Active';
  bool get isTenantActive => tenant == null || tenant!.status == 'Active';

  factory TenantMembershipModel.fromJson(Map<String, dynamic> json) {
    final rawTenant = json['tenantId'];
    TenantSummaryRef? tenantRef;
    String rawId = '';
    if (rawTenant is Map<String, dynamic>) {
      tenantRef = TenantSummaryRef.fromJson(rawTenant);
      rawId = tenantRef.id;
    } else if (rawTenant != null) {
      rawId = rawTenant.toString();
    }

    return TenantMembershipModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      tenant: tenantRef,
      tenantIdRaw: rawId,
      userId: (json['userId'] ?? '').toString(),
      role: (json['role'] ?? 'customer').toString(),
      status: (json['status'] ?? 'Active').toString(),
      joinedAt: json['joinedAt'] != null
          ? DateTime.tryParse(json['joinedAt'].toString())
          : null,
    );
  }
}

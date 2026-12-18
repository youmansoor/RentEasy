class BranchAddress {
  final String street;
  final String city;
  final String state;
  final String country;
  final String postalCode;

  const BranchAddress({
    this.street = '',
    this.city = '',
    this.state = '',
    this.country = '',
    this.postalCode = '',
  });

  String get formatted => [street, city, state, country]
      .where((e) => e.trim().isNotEmpty)
      .join(', ');

  factory BranchAddress.fromJson(Map<String, dynamic> json) {
    return BranchAddress(
      street: (json['street'] ?? '').toString(),
      city: (json['city'] ?? '').toString(),
      state: (json['state'] ?? '').toString(),
      country: (json['country'] ?? '').toString(),
      postalCode: (json['postalCode'] ?? '').toString(),
    );
  }
}

class BranchContact {
  final String phone;
  final String email;
  final String managerName;

  const BranchContact({
    this.phone = '',
    this.email = '',
    this.managerName = '',
  });

  factory BranchContact.fromJson(Map<String, dynamic> json) {
    return BranchContact(
      phone: (json['phone'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      managerName: (json['managerName'] ?? '').toString(),
    );
  }
}

class BranchModel {
  final String id;
  final String name;
  final String code;
  final BranchAddress address;
  final BranchContact contact;
  final String status;

  const BranchModel({
    required this.id,
    required this.name,
    this.code = '',
    this.address = const BranchAddress(),
    this.contact = const BranchContact(),
    this.status = 'Active',
  });

  factory BranchModel.fromJson(Map<String, dynamic> json) {
    return BranchModel(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      code: (json['code'] ?? '').toString(),
      address: json['address'] is Map<String, dynamic>
          ? BranchAddress.fromJson(json['address'] as Map<String, dynamic>)
          : const BranchAddress(),
      contact: json['contact'] is Map<String, dynamic>
          ? BranchContact.fromJson(json['contact'] as Map<String, dynamic>)
          : const BranchContact(),
      status: (json['status'] ?? 'Active').toString(),
    );
  }
}

class UserModel {
  final String id;
  final String? name;
  final String? phone;
  final String? email;
  final String role;
  final DateTime? createdAt;

  UserModel({
    required this.id,
    this.name,
    this.phone,
    this.email,
    required this.role,
    this.createdAt,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
        id: json['id'],
        name: json['name'],
        phone: json['phone'],
        email: json['email'],
        role: json['role'] ?? 'client',
        createdAt: json['created_at'] != null
            ? DateTime.parse(json['created_at'])
            : null,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'phone': phone,
        'email': email,
        'role': role,
        'created_at': createdAt?.toIso8601String(),
      };
}

class GuestModel {
  final String id;
  final String eventId;
  final String name;
  final String phone;
  final int companionsCount;
  final String qrCode;
  final String status;

  GuestModel({
    required this.id,
    required this.eventId,
    required this.name,
    required this.phone,
    required this.companionsCount,
    required this.qrCode,
    required this.status,
  });

  factory GuestModel.fromJson(Map<String, dynamic> json) => GuestModel(
        id: json['id'],
        eventId: json['event_id'],
        name: json['name'],
        phone: json['phone'],
        companionsCount: json['companions_count'] ?? 0,
        qrCode: json['qr_code'],
        status: json['status'],
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'event_id': eventId,
        'name': name,
        'phone': phone,
        'companions_count': companionsCount,
        'qr_code': qrCode,
        'status': status,
      };
}

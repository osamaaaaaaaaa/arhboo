class AttendanceLogModel {
  final String id;
  final String guestId;
  final String eventId;
  final DateTime scannedAt;
  final String? scannerUserId;

  AttendanceLogModel({
    required this.id,
    required this.guestId,
    required this.eventId,
    required this.scannedAt,
    this.scannerUserId,
  });

  factory AttendanceLogModel.fromJson(Map<String, dynamic> json) =>
      AttendanceLogModel(
        id: json['id'],
        guestId: json['guest_id'],
        eventId: json['event_id'],
        scannedAt: DateTime.parse(json['scanned_at']),
        scannerUserId: json['scanner_user_id'],
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'guest_id': guestId,
        'event_id': eventId,
        'scanned_at': scannedAt.toIso8601String(),
        'scanner_user_id': scannerUserId,
      };
}

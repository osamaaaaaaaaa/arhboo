class InvitationModel {
  final String id;
  final String guestId;
  final String eventId;
  final String templateId;
  final String imageUrl;
  final DateTime? sentAt;

  InvitationModel({
    required this.id,
    required this.guestId,
    required this.eventId,
    required this.templateId,
    required this.imageUrl,
    this.sentAt,
  });

  factory InvitationModel.fromJson(Map<String, dynamic> json) =>
      InvitationModel(
        id: json['id'],
        guestId: json['guest_id'],
        eventId: json['event_id'],
        templateId: json['template_id'],
        imageUrl: json['generated_image_url'],
        sentAt:
            json['sent_at'] != null ? DateTime.parse(json['sent_at']) : null,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'guest_id': guestId,
        'event_id': eventId,
        'template_id': templateId,
        'generated_image_url': imageUrl,
        'sent_at': sentAt?.toIso8601String(),
      };
}

class EventModel {
  final String id;
  final String userId;
  final String title;
  final String? description;
  final DateTime eventDate;
  final String location;
  final String status;

  EventModel({
    required this.id,
    required this.userId,
    required this.title,
    this.description,
    required this.eventDate,
    required this.location,
    required this.status,
  });

  factory EventModel.fromJson(Map<String, dynamic> json) => EventModel(
        id: json['id'],
        userId: json['user_id'],
        title: json['title'],
        description: json['description'],
        eventDate: DateTime.parse(json['event_date']),
        location: json['location'],
        status: json['status'],
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'user_id': userId,
        'title': title,
        'description': description,
        'event_date': eventDate.toIso8601String(),
        'location': location,
        'status': status,
      };
}

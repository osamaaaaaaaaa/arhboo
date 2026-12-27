class PlanModel {
  final String id;
  final String name;
  final double price;
  final int maxEvents;
  final int maxGuests;
  final Map<String, dynamic>? features;

  PlanModel({
    required this.id,
    required this.name,
    required this.price,
    required this.maxEvents,
    required this.maxGuests,
    this.features,
  });

  factory PlanModel.fromJson(Map<String, dynamic> json) => PlanModel(
        id: json['id'],
        name: json['name'],
        price: (json['price'] as num).toDouble(),
        maxEvents: json['max_events'],
        maxGuests: json['max_guests'],
        features: json['features'],
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'price': price,
        'max_events': maxEvents,
        'max_guests': maxGuests,
        'features': features,
      };
}

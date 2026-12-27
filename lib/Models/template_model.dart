class TemplateModel {
  final String id;
  final String title;
  final String imageUrl;
  final bool isPremium;

  TemplateModel({
    required this.id,
    required this.title,
    required this.imageUrl,
    required this.isPremium,
  });

  factory TemplateModel.fromJson(Map<String, dynamic> json) => TemplateModel(
        id: json['id'],
        title: json['title'],
        imageUrl: json['image_url'],
        isPremium: json['is_premium'] ?? false,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'image_url': imageUrl,
        'is_premium': isPremium,
      };
}

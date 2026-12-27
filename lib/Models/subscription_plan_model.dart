class SubscriptionPlanModel {
  final String id;
  final String code;
  final String name;
  final String? description;
  final double price;
  final String currency;
  final String interval;
  final bool isActive;
  final int? maxEvents;
  final int? maxGuestsPerEvent;
  final int? maxAssistants;
  final int? maxTemplates;
  final bool canUseCustomTemplates;
  final bool canExportQr;
  final bool canUseCheckin;
  final bool canRemoveBranding;
  final Map<String, dynamic> metadata;
  final int sortOrder;

  SubscriptionPlanModel({
    required this.id,
    required this.code,
    required this.name,
    this.description,
    required this.price,
    required this.currency,
    required this.interval,
    required this.isActive,
    this.maxEvents,
    this.maxGuestsPerEvent,
    this.maxAssistants,
    this.maxTemplates,
    required this.canUseCustomTemplates,
    required this.canExportQr,
    required this.canUseCheckin,
    required this.canRemoveBranding,
    required this.metadata,
    required this.sortOrder,
  });

  factory SubscriptionPlanModel.fromJson(Map<String, dynamic> json) {
    return SubscriptionPlanModel(
      id: json['id'] as String,
      code: json['code'] as String,
      name: json['name'] as String,
      description: json['description'] as String?,
      price: ((json['price'] ?? 0) as num).toDouble(),
      currency: (json['currency'] ?? 'SAR') as String,
      interval: json['interval'] as String,
      isActive: (json['is_active'] ?? true) as bool,
      maxEvents: json['max_events'] as int?,
      maxGuestsPerEvent: json['max_guests_per_event'] as int?,
      maxAssistants: json['max_assistants'] as int?,
      maxTemplates: json['max_templates'] as int?,
      canUseCustomTemplates:
          (json['can_use_custom_templates'] ?? false) as bool,
      canExportQr: (json['can_export_qr'] ?? false) as bool,
      canUseCheckin: (json['can_use_checkin'] ?? false) as bool,
      canRemoveBranding: (json['can_remove_branding'] ?? false) as bool,
      metadata: Map<String, dynamic>.from(json['metadata'] ?? {}),
      sortOrder: (json['sort_order'] ?? 0) as int,
    );
  }

  String get formattedPrice {
    if (price == 0) return 'مجانية';
    final value = price % 1 == 0
        ? price.toInt().toString()
        : price.toStringAsFixed(2);
    return '$value $currency';
  }

  String get intervalLabel {
    switch (interval) {
      case 'monthly':
        return 'شهريا';
      case 'yearly':
        return 'سنويا';
      case 'one_time':
        return 'مرة واحدة';
      default:
        return interval;
    }
  }

  List<String> get featureLabels {
    final labels = <String>[
      maxEvents == null ? 'مناسبات غير محدودة' : 'حتى $maxEvents مناسبة',
      maxGuestsPerEvent == null
          ? 'مدعوون غير محدودين لكل مناسبة'
          : 'حتى $maxGuestsPerEvent مدعو لكل مناسبة',
    ];

    if (maxAssistants != null && maxAssistants! > 0) {
      labels.add('حتى $maxAssistants مساعدين');
    }
    if (maxTemplates != null && maxTemplates! > 0) {
      labels.add('حتى $maxTemplates قوالب محفوظة');
    }
    if (canUseCustomTemplates) labels.add('قوالب وتصاميم مخصصة');
    if (canExportQr) labels.add('تصدير أكواد QR');
    if (canUseCheckin) labels.add('نظام حضور ومسح QR');
    if (canRemoveBranding) labels.add('إزالة علامة Arhboo');

    final extra = metadata['features'];
    if (extra is List) {
      labels.addAll(extra.map((item) => item.toString()));
    }

    return labels;
  }
}

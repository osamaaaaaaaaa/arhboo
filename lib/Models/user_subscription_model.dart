class UserSubscriptionModel {
  final String id;
  final String userId;
  final String planId;
  final String status;
  final DateTime startsAt;
  final DateTime? endsAt;
  final DateTime? canceledAt;
  final String provider;
  final bool autoRenew;
  final double amountPaid;
  final String currency;
  final Map<String, dynamic> metadata;

  UserSubscriptionModel({
    required this.id,
    required this.userId,
    required this.planId,
    required this.status,
    required this.startsAt,
    this.endsAt,
    this.canceledAt,
    required this.provider,
    required this.autoRenew,
    required this.amountPaid,
    required this.currency,
    required this.metadata,
  });

  factory UserSubscriptionModel.fromJson(Map<String, dynamic> json) {
    return UserSubscriptionModel(
      id: json['id'] as String,
      userId: json['user_id'] as String,
      planId: json['plan_id'] as String,
      status: json['status'] as String,
      startsAt: DateTime.parse(json['starts_at'] as String),
      endsAt: json['ends_at'] == null
          ? null
          : DateTime.parse(json['ends_at'] as String),
      canceledAt: json['canceled_at'] == null
          ? null
          : DateTime.parse(json['canceled_at'] as String),
      provider: (json['provider'] ?? 'manual') as String,
      autoRenew: (json['auto_renew'] ?? false) as bool,
      amountPaid: ((json['amount_paid'] ?? 0) as num).toDouble(),
      currency: (json['currency'] ?? 'SAR') as String,
      metadata: Map<String, dynamic>.from(json['metadata'] ?? {}),
    );
  }
}

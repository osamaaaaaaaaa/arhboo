import '../Models/subscription_plan_model.dart';
import '../Models/user_subscription_model.dart';
import 'supabase_service.dart';

class SubscriptionService {
  final _client = SupabaseService.client;

  Future<List<SubscriptionPlanModel>> getActivePlans() async {
    final response = await _client
        .from('subscription_plans')
        .select()
        .eq('is_active', true)
        .order('sort_order')
        .order('price');

    return List<Map<String, dynamic>>.from(
      response,
    ).map(SubscriptionPlanModel.fromJson).toList();
  }

  Future<UserSubscriptionModel?> getCurrentSubscription() async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) return null;

    final response = await _client
        .from('user_subscriptions')
        .select()
        .eq('user_id', userId)
        .inFilter('status', ['trialing', 'active'])
        .order('created_at', ascending: false)
        .limit(1)
        .maybeSingle();

    return response == null ? null : UserSubscriptionModel.fromJson(response);
  }

  Future<UserSubscriptionModel> subscribeToPlan(
    SubscriptionPlanModel plan,
  ) async {
    final userId = _client.auth.currentUser?.id;
    if (userId == null) {
      throw Exception('يجب تسجيل الدخول أولا');
    }

    final now = DateTime.now();
    final endsAt = _calculateEndsAt(now, plan.interval);

    await _client
        .from('user_subscriptions')
        .update({
          'status': 'canceled',
          'canceled_at': now.toIso8601String(),
          'updated_at': now.toIso8601String(),
        })
        .eq('user_id', userId)
        .inFilter('status', ['trialing', 'active']);

    final inserted = await _client
        .from('user_subscriptions')
        .insert({
          'user_id': userId,
          'plan_id': plan.id,
          'status': plan.price == 0 ? 'trialing' : 'active',
          'starts_at': now.toIso8601String(),
          'ends_at': endsAt?.toIso8601String(),
          'provider': 'manual',
          'auto_renew': false,
          'amount_paid': plan.price,
          'currency': plan.currency,
          'metadata': {'source': 'subscriptions_page', 'plan_code': plan.code},
        })
        .select()
        .single();

    return UserSubscriptionModel.fromJson(inserted);
  }

  DateTime? _calculateEndsAt(DateTime startsAt, String interval) {
    switch (interval) {
      case 'monthly':
        return DateTime(startsAt.year, startsAt.month + 1, startsAt.day);
      case 'yearly':
        return DateTime(startsAt.year + 1, startsAt.month, startsAt.day);
      case 'one_time':
      default:
        return null;
    }
  }
}

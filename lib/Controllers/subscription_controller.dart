import 'package:get/get.dart';

import '../Models/subscription_plan_model.dart';
import '../Models/user_subscription_model.dart';
import '../Services/subscription_service.dart';

class SubscriptionController extends GetxController {
  final SubscriptionService _subscriptionService = SubscriptionService();

  final isLoading = false.obs;
  final isSubscribing = false.obs;
  final plans = <SubscriptionPlanModel>[].obs;
  final currentSubscription = Rxn<UserSubscriptionModel>();

  @override
  void onInit() {
    super.onInit();
    loadSubscriptions();
  }

  Future<void> loadSubscriptions() async {
    isLoading.value = true;
    try {
      final results = await Future.wait([
        _subscriptionService.getActivePlans(),
        _subscriptionService.getCurrentSubscription(),
      ]);

      plans.value = results[0] as List<SubscriptionPlanModel>;
      currentSubscription.value = results[1] as UserSubscriptionModel?;
    } catch (e) {
      Get.snackbar('خطأ', 'تعذر تحميل الباقات: $e');
    } finally {
      isLoading.value = false;
    }
  }

  Future<void> subscribe(SubscriptionPlanModel plan) async {
    isSubscribing.value = true;
    try {
      currentSubscription.value = await _subscriptionService.subscribeToPlan(
        plan,
      );
      Get.snackbar('تم الاشتراك', 'تم تفعيل باقة ${plan.name} بنجاح');
    } catch (e) {
      Get.snackbar('خطأ', 'تعذر تفعيل الاشتراك: $e');
    } finally {
      isSubscribing.value = false;
    }
  }
}

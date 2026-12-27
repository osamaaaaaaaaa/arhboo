// ignore_for_file: avoid_print

import 'package:get/get.dart';
import '../services/invitation_service.dart';
import '../models/invitation_model.dart';

class InvitationController extends GetxController {
  final InvitationService _invService = InvitationService();

  var isLoading = false.obs;

  // Mark invitation as sent
  Future<void> sendInvitation(InvitationModel model) async {
    isLoading.value = true;
    try {
      await _invService.markAsSent(model.id!);
      Get.snackbar('Success', 'Invitation sent successfully');
    } catch (e, st) {
      print('SendInvitation Error: $e\n$st');
      Get.snackbar('Error', 'Failed to send invitation');
    } finally {
      isLoading.value = false;
    }
  }
}

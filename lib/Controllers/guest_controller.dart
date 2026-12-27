// ignore_for_file: avoid_print

import 'package:get/get.dart';
import '../models/guest_model.dart';
import '../services/guest_service.dart';

class GuestController extends GetxController {
  final GuestService _guestService = GuestService();

  var isLoading = false.obs;
  var guests = <GuestModel>[].obs;

  // Load guests for event
  Future<void> loadGuests(String eventId) async {
    isLoading.value = true;
    try {
      final data = await _guestService.getGuests(eventId);
      guests.value = data;
    } catch (e, st) {
      print('LoadGuests Error: $e\n$st');
      Get.snackbar('Error', 'Failed to load guests');
    } finally {
      isLoading.value = false;
    }
  }

  // Add guest
  Future<void> addGuest(GuestModel model) async {
    isLoading.value = true;
    try {
      await _guestService.addGuest(model);
      guests.add(model);
      Get.snackbar('Success', 'Guest added successfully');
    } catch (e, st) {
      print('AddGuest Error: $e\n$st');
      Get.snackbar('Error', 'Failed to add guest');
    } finally {
      isLoading.value = false;
    }
  }
}

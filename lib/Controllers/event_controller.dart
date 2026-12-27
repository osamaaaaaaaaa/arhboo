// ignore_for_file: avoid_print

import 'package:get/get.dart';
import '../models/event_model.dart';
import '../services/event_service.dart';

class EventController extends GetxController {
  final EventService _eventService = EventService();

  var isLoading = false.obs;
  var events = <EventModel>[].obs;

  // Fetch events for current user
  Future<void> loadEvents() async {
    isLoading.value = true;
    try {
      final data = await _eventService.getMyEvents();
      events.value = data;
    } catch (e, st) {
      print('LoadEvents Error: $e\n$st');
      Get.snackbar('Error', 'Failed to load events');
    } finally {
      isLoading.value = false;
    }
  }

  // Create new event
  Future<void> createEvent(EventModel model) async {
    isLoading.value = true;
    try {
      await _eventService.createEvent(model);
      await loadEvents(); // refresh list
      Get.snackbar('Success', 'Event created successfully');
    } catch (e, st) {
      print('CreateEvent Error: $e\n$st');
      Get.snackbar('Error', 'Failed to create event');
    } finally {
      isLoading.value = false;
    }
  }

  // Delete event
  Future<void> deleteEvent(String id) async {
    isLoading.value = true;
    try {
      await _eventService.deleteEvent(id);
      events.removeWhere((e) => e.id == id);
      Get.snackbar('Deleted', 'Event deleted successfully');
    } catch (e, st) {
      print('DeleteEvent Error: $e\n$st');
      Get.snackbar('Error', 'Failed to delete event');
    } finally {
      isLoading.value = false;
    }
  }
}

import '../models/event_model.dart';
import 'supabase_service.dart';

class EventService {
  final _client = SupabaseService.client;

  Future<List<EventModel>> getMyEvents() async {
    final res = await _client
        .from('events')
        .select()
        .order('created_at');

    return (res as List)
        .map((e) => EventModel.fromJson(e))
        .toList();
  }

  Future<void> createEvent(EventModel model) async {
    await _client.from('events').insert(model.toJson());
  }

  Future<void> deleteEvent(String id) async {
    await _client.from('events').delete().eq('id', id);
  }
}

import '../models/guest_model.dart';
import 'supabase_service.dart';

class GuestService {
  final _client = SupabaseService.client;

  Future<List<GuestModel>> getGuests(String eventId) async {
    final res = await _client
        .from('guests')
        .select()
        .eq('event_id', eventId);

    return (res as List)
        .map((e) => GuestModel.fromJson(e))
        .toList();
  }

  Future<void> addGuest(GuestModel model) async {
    await _client.from('guests').insert(model.toJson());
  }
}

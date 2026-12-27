import 'supabase_service.dart';

class AttendanceService {
  final _client = SupabaseService.client;

  Future<void> logAttendance(Map<String, dynamic> data) async {
    await _client.from('attendance_logs').insert(data);
  }
}

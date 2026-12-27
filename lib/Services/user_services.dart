import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/user_model.dart';
import 'supabase_service.dart';

class UserService {
  final SupabaseClient _client = SupabaseService.client;

  /// جلب كل المستخدمين (حسب صلاحيات RLS)
  Future<List<UserModel>> getAllUsers() async {
    final res = await _client.from('users').select();
    // .returns<List<Map<String, dynamic>>>();
    return res.map((e) => UserModel.fromJson(e)).toList();
  }

  /// جلب مستخدم واحد بالـ id
  Future<UserModel?> getUserById(String id) async {
    final res = await _client.from('users').select().eq('id', id).maybeSingle();
    return res != null ? UserModel.fromJson(res) : null;
  }

  /// تحديث بيانات المستخدم
  Future<void> updateUser(UserModel user) async {
    await _client.from('users').upsert(user.toJson());

    await _client.from('profiles').upsert({
      'id': user.id,
      'full_name': user.name,
      'email': user.email,
      'phone': user.phone,
      'updated_at': DateTime.now().toIso8601String(),
    });
  }

  /// حذف مستخدم
  Future<void> deleteUser(String id) async {
    await _client.from('users').delete().eq('id', id);
  }
}

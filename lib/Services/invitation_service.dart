import 'package:url_launcher/url_launcher.dart';
import 'supabase_service.dart';

class InvitationService {
  final _client = SupabaseService.client;

  static const String webAppBaseUrl = String.fromEnvironment(
    'ARHBOO_WEB_URL',
    defaultValue: 'http://127.0.0.1:5180',
  );

  String buildPersonalInviteUrl(String qrCode) {
    return '$webAppBaseUrl/?invite=$qrCode';
  }

  String _normalizeWhatsAppPhone(String rawPhone) {
    final digits = rawPhone.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.startsWith('00')) {
      return digits.substring(2);
    }
    // Saudi local mobile (05xxxxxxxx) -> 9665xxxxxxxx
    if (digits.startsWith('05') && digits.length == 10) {
      return '966${digits.substring(1)}';
    }
    // Egyptian local mobile (01xxxxxxxxx) -> 201xxxxxxxxx
    if (digits.startsWith('01') && digits.length == 11) {
      return '20${digits.substring(1)}';
    }
    return digits;
  }

  Future<bool> shareGuestViaWhatsApp({
    required String phone,
    required String guestName,
    required String eventTitle,
    required String inviteUrl,
  }) async {
    final cleanPhone = _normalizeWhatsAppPhone(phone);
    final message =
        'أهلاً بك يا $guestName 🌙\n'
        'يسعدنا ويشرفنا دعوتك لحضور: *$eventTitle*\n\n'
        'يمكنك فتح دعوتك الخاصة وتأكيد حضورك أو الاعتذار والحصول على بطاقة الدخول من خلال الرابط التالي:\n'
        '$inviteUrl';

    final uri = Uri.parse(
      'https://wa.me/$cleanPhone?text=${Uri.encodeComponent(message)}',
    );

    if (await canLaunchUrl(uri)) {
      return launchUrl(uri, mode: LaunchMode.externalApplication);
    }
    return false;
  }

  Future<Map<String, dynamic>> sendGuestInvitation({
    required String eventId,
    required String guestId,
    String channel = 'whatsapp',
  }) async {
    final response = await _client.functions.invoke(
      'send-invitation',
      body: {'event_id': eventId, 'guest_id': guestId, 'channel': channel},
    );

    final data = response.data;
    if (response.status >= 400) {
      throw Exception(
        data is Map ? data['error'] : 'Failed to send invitation',
      );
    }

    return Map<String, dynamic>.from(data as Map);
  }

  Future<void> markAsSent(String invitationId) async {
    await _client
        .from('invitations')
        .update({'sent_at': DateTime.now().toIso8601String()})
        .eq('id', invitationId);
  }
}

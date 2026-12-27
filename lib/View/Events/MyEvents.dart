import 'package:animate_do/animate_do.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'GuestMangment.dart';
import 'QrScaner.dart';

class MyEventsPage extends StatefulWidget {
  const MyEventsPage({super.key, this.showAppBar = true});

  final bool showAppBar;

  @override
  State<MyEventsPage> createState() => _MyEventsPageState();
}

class _MyEventsPageState extends State<MyEventsPage> {
  final SupabaseClient supabase = Supabase.instance.client;

  bool _isLoading = true;
  List<Map<String, dynamic>> _ownedEvents = [];
  List<Map<String, dynamic>> _invitedEvents = [];

  String get _userId {
    final user = supabase.auth.currentUser;
    if (user == null) throw Exception('يجب تسجيل الدخول أولا');
    return user.id;
  }

  @override
  void initState() {
    super.initState();
    _loadEvents();
  }

  Future<void> _loadEvents() async {
    try {
      setState(() => _isLoading = true);
      await Future.wait([_loadOwnedEvents(), _loadInvitedEvents()]);
    } catch (e) {
      _showSnack('تعذر تحميل المناسبات: $e', isError: true);
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _loadOwnedEvents() async {
    final events = await supabase
        .from('events')
        .select(
          'id, title, event_type, description, cover_image_url, invitation_image_url, starts_at, location_name, location_address, status, invite_type, created_at, event_templates!events_template_id_fkey(background_image_url, preview_image_url)',
        )
        .eq('owner_user_id', _userId)
        .order('starts_at', ascending: true, nullsFirst: false);

    final rows = List<Map<String, dynamic>>.from(events);

    for (final event in rows) {
      final eventId = event['id'] as String;
      final guests = await supabase
          .from('event_guests')
          .select('id, rsvp_status, is_checked_in')
          .eq('event_id', eventId);

      final guestRows = List<Map<String, dynamic>>.from(guests);
      event['guest_count'] = guestRows.length;
      event['confirmed_count'] = guestRows
          .where((guest) => guest['rsvp_status'] == 'confirmed')
          .length;
      event['checked_in_count'] = guestRows
          .where((guest) => guest['is_checked_in'] == true)
          .length;
    }

    _ownedEvents = rows;
  }

  Future<void> _loadInvitedEvents() async {
    final profile = await supabase
        .from('profiles')
        .select('phone')
        .eq('id', _userId)
        .maybeSingle();

    final phone = (profile?['phone'] ?? '').toString().trim();
    if (phone.isEmpty) {
      _invitedEvents = [];
      return;
    }

    final response = await supabase
        .from('event_guests')
        .select(
          'id, full_name, phone, rsvp_status, companions_confirmed, invitation_url, events!event_guests_event_id_fkey(id, title, cover_image_url, invitation_image_url, starts_at, location_name, location_address, status, event_templates!events_template_id_fkey(background_image_url, preview_image_url))',
        )
        .eq('phone', phone)
        .order('created_at', ascending: false);

    _invitedEvents = List<Map<String, dynamic>>.from(response);
  }

  void _showSnack(String message, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: isError ? Colors.redAccent : Colors.green,
      ),
    );
  }

  String _formatDate(dynamic value) {
    if (value == null) return 'لم يحدد الموعد';
    final date = DateTime.tryParse(value.toString());
    if (date == null) return 'لم يحدد الموعد';
    return '${date.day}/${date.month}/${date.year} - ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'published':
        return 'منشورة';
      case 'cancelled':
        return 'ملغاة';
      case 'completed':
        return 'مكتملة';
      case 'draft':
      default:
        return 'مسودة';
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'published':
        return Colors.green;
      case 'cancelled':
        return Colors.redAccent;
      case 'completed':
        return Colors.blueAccent;
      default:
        return Colors.orangeAccent;
    }
  }

  String _rsvpLabel(String status) {
    switch (status) {
      case 'confirmed':
        return 'تم تأكيد الحضور';
      case 'declined':
        return 'تم الاعتذار';
      default:
        return 'بانتظار الرد';
    }
  }

  Future<void> _updateRsvp(
    Map<String, dynamic> invitation,
    String status,
  ) async {
    final oldStatus = (invitation['rsvp_status'] ?? 'pending').toString();
    final guestId = invitation['id'] as String;
    final event = Map<String, dynamic>.from(invitation['events'] as Map);
    final eventId = event['id'] as String;
    final now = DateTime.now().toIso8601String();

    await supabase
        .from('event_guests')
        .update({'rsvp_status': status, 'responded_at': now, 'updated_at': now})
        .eq('id', guestId);

    await supabase.from('guest_rsvp_logs').insert({
      'guest_id': guestId,
      'event_id': eventId,
      'old_status': oldStatus,
      'new_status': status,
      'companions_confirmed': invitation['companions_confirmed'] ?? 0,
      'responded_via': 'mobile_app',
    });

    await _loadInvitedEvents();
    if (mounted) setState(() {});
    _showSnack('تم تحديث حالة الدعوة');
  }

  @override
  Widget build(BuildContext context) {
    final content = DefaultTabController(
      length: 2,
      child: Column(
        children: [
          _buildHeader(),
          Expanded(
            child: _isLoading
                ? const Center(
                    child: CircularProgressIndicator(color: Color(0xFFD4AF37)),
                  )
                : RefreshIndicator(
                    onRefresh: _loadEvents,
                    color: const Color(0xFFD4AF37),
                    child: TabBarView(
                      children: [_buildOwnedEvents(), _buildInvitedEvents()],
                    ),
                  ),
          ),
        ],
      ),
    );

    if (!widget.showAppBar) {
      return ColoredBox(color: const Color(0xFF121212), child: content);
    }

    return Scaffold(
      backgroundColor: const Color(0xFF121212),
      body: SafeArea(child: content),
    );
  }

  Widget _buildHeader() {
    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(18, widget.showAppBar ? 10 : 48, 18, 16),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF121212), Color(0xFF1D1A12)],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              if (widget.showAppBar)
                IconButton(
                  onPressed: () => Navigator.maybePop(context),
                  icon: const Icon(
                    Icons.arrow_back_ios_new,
                    color: Colors.white,
                  ),
                ),
              const Expanded(
                child: Text(
                  'مناسباتي',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 26,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              IconButton(
                tooltip: 'تحديث',
                onPressed: _isLoading ? null : _loadEvents,
                icon: const Icon(Icons.refresh, color: Color(0xFFD4AF37)),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            'تابع مناسباتك ودعواتك من مكان واحد',
            style: TextStyle(
              color: Colors.white.withOpacity(0.55),
              fontSize: 13,
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              _headerStat('منظمة', '${_ownedEvents.length}'),
              const SizedBox(width: 10),
              _headerStat('دعوات', '${_invitedEvents.length}'),
              const SizedBox(width: 10),
              _headerStat(
                'قادمة',
                '${_ownedEvents.where((event) {
                  final date = DateTime.tryParse((event['starts_at'] ?? '').toString());
                  return date != null && date.isAfter(DateTime.now());
                }).length}',
                highlighted: true,
              ),
            ],
          ),
          const SizedBox(height: 16),
          Container(
            height: 48,
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.06),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white10),
            ),
            child: TabBar(
              indicator: BoxDecoration(
                color: const Color(0xFFD4AF37),
                borderRadius: BorderRadius.circular(12),
              ),
              indicatorSize: TabBarIndicatorSize.tab,
              dividerColor: Colors.transparent,
              labelColor: Colors.black,
              unselectedLabelColor: Colors.white60,
              labelStyle: const TextStyle(fontWeight: FontWeight.bold),
              tabs: const [
                Tab(text: 'أنشأتها'),
                Tab(text: 'دعواتي'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _headerStat(String label, String value, {bool highlighted = false}) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: highlighted
              ? const Color(0xFFD4AF37).withOpacity(0.14)
              : Colors.white.withOpacity(0.05),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: highlighted
                ? const Color(0xFFD4AF37).withOpacity(0.35)
                : Colors.white10,
          ),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: TextStyle(
                color: highlighted ? const Color(0xFFD4AF37) : Colors.white,
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 3),
            Text(
              label,
              style: const TextStyle(color: Colors.white54, fontSize: 12),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildOwnedEvents() {
    if (_ownedEvents.isEmpty) {
      return _emptyState(
        icon: Icons.event_busy_outlined,
        title: 'لا توجد مناسبات بعد',
        subtitle: 'ابدأ بإنشاء مناسبة جديدة ثم أضف المدعوين وأرسل الدعوات.',
      );
    }

    return ListView.builder(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(18),
      itemCount: _ownedEvents.length,
      itemBuilder: (context, index) => FadeInUp(
        delay: Duration(milliseconds: index * 70),
        child: _ownedEventCard(_ownedEvents[index]),
      ),
    );
  }

  Widget _buildInvitedEvents() {
    if (_invitedEvents.isEmpty) {
      return _emptyState(
        icon: Icons.mark_email_unread_outlined,
        title: 'لا توجد دعوات مرتبطة برقمك',
        subtitle: 'عند وصول دعوة على رقم حسابك ستظهر هنا مع إمكانية الرد.',
      );
    }

    return ListView.builder(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(18),
      itemCount: _invitedEvents.length,
      itemBuilder: (context, index) => FadeInUp(
        delay: Duration(milliseconds: index * 70),
        child: _invitedEventCard(_invitedEvents[index]),
      ),
    );
  }

  Widget _ownedEventCard(Map<String, dynamic> event) {
    final status = (event['status'] ?? 'draft').toString();
    return _baseCard(
      imageUrl: _eventDesignImageUrl(event),
      badge: _statusLabel(status),
      badgeColor: _statusColor(status),
      title: (event['title'] ?? 'مناسبة بدون عنوان').toString(),
      date: _formatDate(event['starts_at']),
      location:
          (event['location_name'] ??
                  event['location_address'] ??
                  'لم يحدد المكان')
              .toString(),
      footer: Row(
        children: [
          _metric(Icons.people_outline, '${event['guest_count'] ?? 0} مدعو'),
          const SizedBox(width: 10),
          _metric(
            Icons.how_to_reg_outlined,
            '${event['confirmed_count'] ?? 0} مؤكد',
          ),
          const SizedBox(width: 10),
          _metric(
            Icons.qr_code_scanner,
            '${event['checked_in_count'] ?? 0} حضور',
          ),
          const Spacer(),
          IconButton(
            tooltip: 'المدعوون',
            onPressed: () => Get.to(() => const GuestsManagementPage()),
            icon: const Icon(Icons.group_outlined, color: Color(0xFFD4AF37)),
          ),
          IconButton(
            tooltip: 'مسح QR',
            onPressed: () => Get.to(() => QRScannerPage()),
            icon: const Icon(Icons.qr_code_2, color: Color(0xFFD4AF37)),
          ),
        ],
      ),
    );
  }

  Widget _invitedEventCard(Map<String, dynamic> invitation) {
    final event = Map<String, dynamic>.from(invitation['events'] as Map);
    final status = (invitation['rsvp_status'] ?? 'pending').toString();

    return _baseCard(
      imageUrl: _eventDesignImageUrl(event),
      badge: _rsvpLabel(status),
      badgeColor: status == 'confirmed'
          ? Colors.green
          : status == 'declined'
          ? Colors.redAccent
          : Colors.orangeAccent,
      title: (event['title'] ?? 'دعوة مناسبة').toString(),
      date: _formatDate(event['starts_at']),
      location:
          (event['location_name'] ??
                  event['location_address'] ??
                  'لم يحدد المكان')
              .toString(),
      footer: Row(
        children: [
          Expanded(
            child: OutlinedButton.icon(
              onPressed: status == 'confirmed'
                  ? null
                  : () => _updateRsvp(invitation, 'confirmed'),
              icon: const Icon(Icons.check_circle_outline),
              label: const Text('تأكيد'),
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.green,
                side: const BorderSide(color: Colors.green),
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: OutlinedButton.icon(
              onPressed: status == 'declined'
                  ? null
                  : () => _updateRsvp(invitation, 'declined'),
              icon: const Icon(Icons.cancel_outlined),
              label: const Text('اعتذار'),
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.redAccent,
                side: const BorderSide(color: Colors.redAccent),
              ),
            ),
          ),
        ],
      ),
    );
  }

  String? _eventDesignImageUrl(Map<String, dynamic> event) {
    for (final key in ['invitation_image_url', 'cover_image_url']) {
      final value = (event[key] ?? '').toString();
      if (value.isNotEmpty) return value;
    }

    final template = event['event_templates'];
    if (template is Map) {
      for (final key in ['background_image_url', 'preview_image_url']) {
        final value = (template[key] ?? '').toString();
        if (value.isNotEmpty) return value;
      }
    }

    return null;
  }

  Widget _baseCard({
    required String? imageUrl,
    required String badge,
    required Color badgeColor,
    required String title,
    required String date,
    required String location,
    required Widget footer,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 20),
      decoration: BoxDecoration(
        color: const Color(0xFF1E1E1E),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.white10),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.16),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Stack(
            children: [
              SizedBox(
                height: 125,
                width: double.infinity,
                child: imageUrl == null || imageUrl.isEmpty
                    ? Container(
                        decoration: const BoxDecoration(
                          gradient: LinearGradient(
                            colors: [Color(0xFF2C3E50), Color(0xFF4CA1AF)],
                          ),
                        ),
                        child: const Icon(
                          Icons.celebration_outlined,
                          color: Color(0xFFD4AF37),
                          size: 42,
                        ),
                      )
                    : Image.network(imageUrl, fit: BoxFit.cover),
              ),
              Positioned(
                top: 12,
                right: 12,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: badgeColor,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    badge,
                    style: const TextStyle(
                      color: Colors.black,
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.all(15),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 8),
                _infoRow(Icons.calendar_month_outlined, date),
                const SizedBox(height: 5),
                _infoRow(Icons.location_on_outlined, location),
                const Divider(color: Colors.white10, height: 24),
                footer,
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _metric(IconData icon, String label) {
    return Flexible(
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: Colors.grey, size: 17),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              label,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(color: Colors.grey, fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }

  Widget _infoRow(IconData icon, String text) {
    return Row(
      children: [
        Icon(icon, color: Colors.grey, size: 16),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            text,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: Colors.grey, fontSize: 13),
          ),
        ),
      ],
    );
  }

  Widget _emptyState({
    required IconData icon,
    required String title,
    required String subtitle,
  }) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(28),
      children: [
        const SizedBox(height: 90),
        Icon(icon, color: const Color(0xFFD4AF37), size: 58),
        const SizedBox(height: 16),
        Text(
          title,
          textAlign: TextAlign.center,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 20,
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 8),
        Text(
          subtitle,
          textAlign: TextAlign.center,
          style: const TextStyle(color: Colors.white54, height: 1.5),
        ),
      ],
    );
  }
}

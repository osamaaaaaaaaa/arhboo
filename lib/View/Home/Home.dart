// ignore_for_file: deprecated_member_use

import 'package:arhboo/Utils/arhboo_theme.dart';
import 'package:arhboo/View/Events/CreateEvent.dart';
import 'package:arhboo/View/Events/DesignEvent.dart';
import 'package:arhboo/View/Events/GuestMangment.dart';
import 'package:arhboo/View/Events/MyEvents.dart';
import 'package:arhboo/View/Events/QrScaner.dart';
import 'package:arhboo/View/Settings/Profile.dart';
import 'package:arhboo/View/Subscriptions/Subscriptions.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class ProfessionalHomePage extends StatefulWidget {
  const ProfessionalHomePage({super.key});

  @override
  State<ProfessionalHomePage> createState() => _ProfessionalHomePageState();
}

class _ProfessionalHomePageState extends State<ProfessionalHomePage> {
  int _currentIndex = 0;

  Widget _pageForIndex(int index) {
    switch (index) {
      case 1:
        return const MyEventsPage(showAppBar: false);
      case 2:
        return ArhaboSubscriptionsPage();
      case 3:
        return const ProfilePage(showBackButton: false);
      default:
        return _HomeTab(
          onSwitchTab: (tab) => setState(() => _currentIndex = tab),
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        extendBody: true,
        backgroundColor: ArhbooTheme.obsidian,
        body: AnimatedSwitcher(
          duration: const Duration(milliseconds: 280),
          child: KeyedSubtree(
            key: ValueKey(_currentIndex),
            child: _pageForIndex(_currentIndex),
          ),
        ),
        bottomNavigationBar: _LuxuryNavBar(
          currentIndex: _currentIndex,
          onChanged: (index) => setState(() => _currentIndex = index),
        ),
      ),
    );
  }
}

class _LuxuryNavBar extends StatelessWidget {
  final int currentIndex;
  final ValueChanged<int> onChanged;

  const _LuxuryNavBar({required this.currentIndex, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    const items = [
      (icon: Icons.home_rounded, label: 'الرئيسية'),
      (icon: Icons.event_note_rounded, label: 'مناسباتي'),
      (icon: Icons.workspace_premium_rounded, label: 'الباقات'),
      (icon: Icons.person_outline_rounded, label: 'حسابي'),
    ];

    return SafeArea(
      top: false,
      child: Container(
        margin: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
        decoration: BoxDecoration(
          color: ArhbooTheme.card,
          borderRadius: BorderRadius.circular(28),
          border: Border.all(color: ArhbooTheme.border),
        ),
        child: Row(
          children: List.generate(items.length, (i) {
            final selected = i == currentIndex;
            final item = items[i];
            return Expanded(
              child: GestureDetector(
                onTap: () => onChanged(i),
                behavior: HitTestBehavior.opaque,
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  decoration: BoxDecoration(
                    color: selected
                        ? ArhbooTheme.gold.withValues(alpha: 0.14)
                        : Colors.transparent,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        item.icon,
                        size: 21,
                        color: selected ? ArhbooTheme.gold : ArhbooTheme.muted,
                      ),
                      const SizedBox(height: 3),
                      Text(
                        item.label,
                        style: GoogleFonts.tajawal(
                          fontSize: 11,
                          fontWeight:
                              selected ? FontWeight.bold : FontWeight.w500,
                          color: selected ? ArhbooTheme.gold : ArhbooTheme.muted,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          }),
        ),
      ),
    );
  }
}

class _HomeTab extends StatefulWidget {
  final ValueChanged<int> onSwitchTab;

  const _HomeTab({required this.onSwitchTab});

  @override
  State<_HomeTab> createState() => _HomeTabState();
}

class _HomeTabState extends State<_HomeTab> {
  final _supabase = Supabase.instance.client;

  bool _loading = true;
  String _hostName = 'مضيف أرحبوا';
  int _eventsCount = 0;
  int _guestsCount = 0;
  int _confirmedCount = 0;
  int _checkedInCount = 0;
  List<Map<String, dynamic>> _upcomingEvents = [];

  @override
  void initState() {
    super.initState();
    _loadDashboard();
  }

  Future<void> _loadDashboard() async {
    final user = _supabase.auth.currentUser;
    if (user == null) return;

    setState(() => _loading = true);
    try {
      final profile = await _supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .maybeSingle();

      final events = await _supabase
          .from('events')
          .select('id, title, starts_at, location_name, status')
          .or('owner_user_id.eq.${user.id},user_id.eq.${user.id}')
          .order('created_at', ascending: false);

      final eventRows = List<Map<String, dynamic>>.from(events);
      int totalGuests = 0;
      int confirmed = 0;
      int checkedIn = 0;

      if (eventRows.isNotEmpty) {
        final ids = eventRows.map((e) => e['id'].toString()).toList();
        final guests = await _supabase
            .from('event_guests')
            .select('rsvp_status, is_checked_in')
            .inFilter('event_id', ids);

        final guestRows = List<Map<String, dynamic>>.from(guests);
        totalGuests = guestRows.length;
        confirmed = guestRows
            .where((g) => g['rsvp_status'] == 'confirmed')
            .length;
        checkedIn = guestRows
            .where((g) => g['is_checked_in'] == true)
            .length;
      }

      if (!mounted) return;
      setState(() {
        _hostName = (profile?['full_name'] ??
                user.userMetadata?['name'] ??
                'مضيف أرحبوا')
            .toString();
        _eventsCount = eventRows.length;
        _guestsCount = totalGuests;
        _confirmedCount = confirmed;
        _checkedInCount = checkedIn;
        _upcomingEvents = eventRows.take(3).toList();
      });
    } catch (_) {
      // keep safe defaults on transient network error
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: RefreshIndicator(
        color: ArhbooTheme.gold,
        backgroundColor: ArhbooTheme.card,
        onRefresh: _loadDashboard,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(18, 16, 18, 110),
          children: [
            // Top Greeting Header
            Row(
              children: [
                const ArhbooCrest(size: 52),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'أهلاً بك، $_hostName',
                        style: GoogleFonts.amiri(
                          fontSize: 22,
                          fontWeight: FontWeight.bold,
                          color: ArhbooTheme.ivory,
                        ),
                      ),
                      Text(
                        'لوحة قيادة مناسباتك وضيوفك',
                        style: GoogleFonts.tajawal(
                          fontSize: 12,
                          color: ArhbooTheme.muted,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => Get.to(() => QRScannerPage()),
                  style: IconButton.styleFrom(
                    backgroundColor: ArhbooTheme.card,
                    side: const BorderSide(color: ArhbooTheme.border),
                  ),
                  icon: const Icon(
                    Icons.qr_code_scanner_rounded,
                    color: ArhbooTheme.gold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),

            // Royal Stats Banner
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: ArhbooTheme.card,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: ArhbooTheme.border),
              ),
              child: _loading
                  ? const Center(
                      child: Padding(
                        padding: EdgeInsets.symmetric(vertical: 16),
                        child: CircularProgressIndicator(
                          color: ArhbooTheme.gold,
                          strokeWidth: 2,
                        ),
                      ),
                    )
                  : Row(
                      children: [
                        _StatCell(label: 'المناسبات', value: '$_eventsCount'),
                        _dividerV(),
                        _StatCell(label: 'المدعوين', value: '$_guestsCount'),
                        _dividerV(),
                        _StatCell(label: 'المؤكدين', value: '$_confirmedCount'),
                        _dividerV(),
                        _StatCell(label: 'الحضور', value: '$_checkedInCount'),
                      ],
                    ),
            ),
            const SizedBox(height: 24),

            Text(
              'إجراءات سريعة',
              style: GoogleFonts.tajawal(
                fontSize: 15,
                fontWeight: FontWeight.bold,
                color: ArhbooTheme.ivory,
              ),
            ),
            const SizedBox(height: 12),

            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              childAspectRatio: 1.35,
              children: [
                _ActionTile(
                  icon: Icons.add_circle_outline_rounded,
                  title: 'إنشاء مناسبة',
                  subtitle: 'أضف تفاصيل الحفل',
                  highlight: true,
                  onTap: () => Get.to(() => ArhaboCreateEventPage()),
                ),
                _ActionTile(
                  icon: Icons.people_alt_outlined,
                  title: 'إدارة المدعوين',
                  subtitle: 'إرسال روابط واتساب',
                  onTap: () => Get.to(() => const GuestsManagementPage()),
                ),
                _ActionTile(
                  icon: Icons.palette_outlined,
                  title: 'استوديو الدعوات',
                  subtitle: 'تخصيص البطاقة والغلاف',
                  onTap: () => Get.to(() => ArhaboCompleteStudio()),
                ),
                _ActionTile(
                  icon: Icons.qr_code_scanner_rounded,
                  title: 'ماسح البوابة',
                  subtitle: 'تحقق من دخول الضيوف',
                  onTap: () => Get.to(() => QRScannerPage()),
                ),
              ],
            ),
            const SizedBox(height: 24),

            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'أحدث المناسبات',
                  style: GoogleFonts.tajawal(
                    fontSize: 15,
                    fontWeight: FontWeight.bold,
                    color: ArhbooTheme.ivory,
                  ),
                ),
                TextButton(
                  onPressed: () => widget.onSwitchTab(1),
                  child: Text(
                    'عرض الكل',
                    style: GoogleFonts.tajawal(
                      fontSize: 12,
                      color: ArhbooTheme.gold,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),

            if (_upcomingEvents.isEmpty && !_loading)
              Container(
                padding: const EdgeInsets.all(22),
                decoration: BoxDecoration(
                  color: ArhbooTheme.card,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: ArhbooTheme.borderSubtle),
                ),
                child: Column(
                  children: [
                    const Icon(
                      Icons.event_available_rounded,
                      color: ArhbooTheme.gold,
                      size: 32,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'لا توجد مناسبات بعد',
                      style: GoogleFonts.tajawal(
                        fontWeight: FontWeight.bold,
                        color: ArhbooTheme.ivory,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'ابدأ بإنشاء مناسبتك الأولى وإرسال روابط الدعوة لضيوفك.',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.tajawal(
                        fontSize: 12,
                        color: ArhbooTheme.muted,
                      ),
                    ),
                  ],
                ),
              )
            else
              ..._upcomingEvents.map((ev) {
                return Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  decoration: BoxDecoration(
                    color: ArhbooTheme.card,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: ArhbooTheme.borderSubtle),
                  ),
                  child: ListTile(
                    onTap: () => Get.to(() => const GuestsManagementPage()),
                    leading: Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        color: ArhbooTheme.cardElevated,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: ArhbooTheme.border),
                      ),
                      child: const Icon(
                        Icons.celebration_outlined,
                        color: ArhbooTheme.gold,
                        size: 20,
                      ),
                    ),
                    title: Text(
                      (ev['title'] ?? 'مناسبة').toString(),
                      style: GoogleFonts.tajawal(
                        fontWeight: FontWeight.bold,
                        fontSize: 14,
                        color: ArhbooTheme.ivory,
                      ),
                    ),
                    subtitle: Text(
                      (ev['location_name'] ?? 'الموقع غير محدد').toString(),
                      style: GoogleFonts.tajawal(
                        fontSize: 12,
                        color: ArhbooTheme.muted,
                      ),
                    ),
                    trailing: const Icon(
                      Icons.chevron_left_rounded,
                      color: ArhbooTheme.gold,
                    ),
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }

  Widget _dividerV() => Container(
        width: 1,
        height: 30,
        color: ArhbooTheme.borderSubtle,
      );
}

class _StatCell extends StatelessWidget {
  final String label;
  final String value;

  const _StatCell({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Text(
            value,
            style: GoogleFonts.cormorantGaramond(
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: ArhbooTheme.gold,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: GoogleFonts.tajawal(
              fontSize: 11,
              color: ArhbooTheme.muted,
            ),
          ),
        ],
      ),
    );
  }
}

class _ActionTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final bool highlight;
  final VoidCallback onTap;

  const _ActionTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    this.highlight = false,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: highlight ? ArhbooTheme.cardElevated : ArhbooTheme.card,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: highlight ? ArhbooTheme.gold : ArhbooTheme.borderSubtle,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: highlight
                    ? ArhbooTheme.gold
                    : ArhbooTheme.cardElevated,
                borderRadius: BorderRadius.circular(10),
                border: highlight
                    ? null
                    : Border.all(color: ArhbooTheme.border),
              ),
              child: Icon(
                icon,
                size: 20,
                color: highlight ? const Color(0xFF14110B) : ArhbooTheme.gold,
              ),
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: GoogleFonts.tajawal(
                    fontSize: 13.5,
                    fontWeight: FontWeight.bold,
                    color: ArhbooTheme.ivory,
                  ),
                ),
                Text(
                  subtitle,
                  style: GoogleFonts.tajawal(
                    fontSize: 11,
                    color: ArhbooTheme.muted,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

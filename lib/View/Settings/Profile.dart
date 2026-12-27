import 'package:animate_do/animate_do.dart';
import 'package:arhboo/View/Auth/Auth.dart';
import 'package:arhboo/View/Subscriptions/Subscriptions.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class ProfilePage extends StatefulWidget {
  const ProfilePage({super.key, this.showBackButton = true});

  final bool showBackButton;

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  final SupabaseClient supabase = Supabase.instance.client;

  bool _isLoading = true;
  Map<String, dynamic>? _profile;
  Map<String, dynamic>? _subscription;
  int _eventsCount = 0;
  int _guestsCount = 0;
  int _checkedInCount = 0;

  String get _userId {
    final user = supabase.auth.currentUser;
    if (user == null) throw Exception('يجب تسجيل الدخول أولا');
    return user.id;
  }

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    try {
      setState(() => _isLoading = true);

      final profile = await supabase
          .from('profiles')
          .select('id, full_name, email, phone, avatar_url, city, country_code')
          .eq('id', _userId)
          .maybeSingle();

      final events = await supabase
          .from('events')
          .select('id')
          .eq('owner_user_id', _userId);

      final guests = await supabase
          .from('event_guests')
          .select('id, is_checked_in')
          .eq('owner_user_id', _userId);

      final subscription = await supabase
          .from('user_subscriptions')
          .select(
            'id, status, starts_at, ends_at, subscription_plans!user_subscriptions_plan_id_fkey(name, code, price, currency)',
          )
          .eq('user_id', _userId)
          .inFilter('status', ['trialing', 'active'])
          .order('created_at', ascending: false)
          .limit(1)
          .maybeSingle();

      final guestRows = List<Map<String, dynamic>>.from(guests);

      _profile = profile == null ? null : Map<String, dynamic>.from(profile);
      _eventsCount = List<Map<String, dynamic>>.from(events).length;
      _guestsCount = guestRows.length;
      _checkedInCount = guestRows
          .where((guest) => guest['is_checked_in'] == true)
          .length;
      _subscription = subscription == null
          ? null
          : Map<String, dynamic>.from(subscription);
    } catch (e) {
      _showSnack('تعذر تحميل الحساب: $e', isError: true);
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  String get _name {
    final name = (_profile?['full_name'] ?? '').toString().trim();
    if (name.isNotEmpty) return name;
    return supabase.auth.currentUser?.phone ?? 'مستخدم Arhboo';
  }

  String get _email {
    final email = (_profile?['email'] ?? '').toString().trim();
    if (email.isNotEmpty) return email;
    return supabase.auth.currentUser?.email ?? 'لم يتم إضافة بريد إلكتروني';
  }

  String get _phone {
    final phone = (_profile?['phone'] ?? '').toString().trim();
    if (phone.isNotEmpty) return phone;
    return supabase.auth.currentUser?.phone ?? '';
  }

  String get _planName {
    final plan = _subscription?['subscription_plans'];
    if (plan is Map && plan['name'] != null) return plan['name'].toString();
    return 'لا توجد باقة نشطة';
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

  Future<void> _showEditProfileSheet() async {
    final nameController = TextEditingController(text: _name);
    final emailController = TextEditingController(
      text: _email.startsWith('لم يتم') ? '' : _email,
    );
    final phoneController = TextEditingController(text: _phone);
    final cityController = TextEditingController(
      text: (_profile?['city'] ?? '').toString(),
    );

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF1E1E1E),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (context) => Padding(
        padding: EdgeInsets.fromLTRB(
          18,
          18,
          18,
          MediaQuery.of(context).viewInsets.bottom + 18,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 48,
                height: 5,
                decoration: BoxDecoration(
                  color: Colors.white24,
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              const SizedBox(height: 18),
              const Text(
                'تعديل الحساب',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 18),
              _input(nameController, 'الاسم الكامل', Icons.person_outline),
              const SizedBox(height: 12),
              _input(
                emailController,
                'البريد الإلكتروني',
                Icons.email_outlined,
              ),
              const SizedBox(height: 12),
              _input(phoneController, 'رقم الجوال', Icons.phone_outlined),
              const SizedBox(height: 12),
              _input(cityController, 'المدينة', Icons.location_city_outlined),
              const SizedBox(height: 18),
              SizedBox(
                width: double.infinity,
                height: 50,
                child: ElevatedButton.icon(
                  icon: const Icon(Icons.save_outlined),
                  label: const Text('حفظ التعديلات'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFFD4AF37),
                    foregroundColor: Colors.black,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  onPressed: () async {
                    try {
                      final navigator = Navigator.of(context);
                      final patch = {
                        'id': _userId,
                        'full_name': nameController.text.trim(),
                        'email': emailController.text.trim().isEmpty
                            ? null
                            : emailController.text.trim(),
                        'phone': phoneController.text.trim(),
                        'city': cityController.text.trim().isEmpty
                            ? null
                            : cityController.text.trim(),
                        'updated_at': DateTime.now().toIso8601String(),
                      };

                      await supabase.from('profiles').upsert(patch);
                      await supabase.from('users').upsert({
                        'id': _userId,
                        'name': patch['full_name'],
                        'email': patch['email'],
                        'phone': patch['phone'],
                      });

                      navigator.pop();
                      await _loadProfile();
                      _showSnack('تم تحديث بيانات الحساب');
                    } catch (e) {
                      _showSnack('تعذر حفظ البيانات: $e', isError: true);
                    }
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _signOut() async {
    final shouldLogout = await showDialog<bool>(
      context: context,
      builder: (context) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          backgroundColor: const Color(0xFF1E1E1E),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
          title: const Text(
            'تسجيل الخروج',
            style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
          ),
          content: const Text(
            'هل تريد تسجيل الخروج من حسابك؟',
            style: TextStyle(color: Colors.white70),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text(
                'إلغاء',
                style: TextStyle(color: Colors.white70),
              ),
            ),
            ElevatedButton.icon(
              onPressed: () => Navigator.pop(context, true),
              icon: const Icon(Icons.logout, size: 18),
              label: const Text('خروج'),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.redAccent,
                foregroundColor: Colors.white,
              ),
            ),
          ],
        ),
      ),
    );

    if (shouldLogout != true) return;

    try {
      await supabase.auth.signOut();
      Get.offAll(() => AuthScreen());
    } catch (e) {
      _showSnack('تعذر تسجيل الخروج: $e', isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF121212),
      appBar: widget.showBackButton
          ? AppBar(
              backgroundColor: Colors.transparent,
              elevation: 0,
              iconTheme: const IconThemeData(color: Colors.white),
              title: const Text('حسابي'),
              centerTitle: true,
            )
          : null,
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: Color(0xFFD4AF37)),
            )
          : RefreshIndicator(
              onRefresh: _loadProfile,
              color: const Color(0xFFD4AF37),
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                child: Column(
                  children: [
                    _buildHeader(),
                    _buildStatsSection(),
                    _buildPlanCard(),
                    _buildSettingsList(),
                    const SizedBox(height: 28),
                  ],
                ),
              ),
            ),
    );
  }

  Widget _buildHeader() {
    final avatarUrl = (_profile?['avatar_url'] ?? '').toString();

    return SizedBox(
      height: widget.showBackButton ? 320 : 300,
      child: Stack(
        children: [
          Container(
            height: 195,
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFFD4AF37), Color(0xFF8E6E17)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.vertical(bottom: Radius.circular(50)),
            ),
          ),
          if (!widget.showBackButton)
            const Positioned(
              top: 48,
              right: 24,
              child: Text(
                'حسابي',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          Align(
            alignment: Alignment.bottomCenter,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ZoomIn(
                  duration: const Duration(milliseconds: 500),
                  child: Container(
                    padding: const EdgeInsets.all(5),
                    decoration: const BoxDecoration(
                      color: Colors.white,
                      shape: BoxShape.circle,
                    ),
                    child: CircleAvatar(
                      radius: 60,
                      backgroundColor: const Color(0xFF1A1A1A),
                      backgroundImage: avatarUrl.isEmpty
                          ? null
                          : NetworkImage(avatarUrl),
                      child: avatarUrl.isEmpty
                          ? Text(
                              _name.trim().isEmpty ? 'A' : _name.trim()[0],
                              style: const TextStyle(
                                color: Color(0xFFD4AF37),
                                fontSize: 34,
                                fontWeight: FontWeight.bold,
                              ),
                            )
                          : null,
                    ),
                  ),
                ),
                const SizedBox(height: 15),
                Text(
                  _name,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  _email,
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.grey[400], fontSize: 14),
                ),
                if (_phone.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    _phone,
                    style: TextStyle(color: Colors.grey[600], fontSize: 13),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatsSection() {
    return FadeInUp(
      delay: const Duration(milliseconds: 120),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
        child: Row(
          children: [
            _statItem('$_eventsCount', 'مناسباتي'),
            _statItem('$_guestsCount', 'المدعوون'),
            _statItem('$_checkedInCount', 'الحضور'),
          ],
        ),
      ),
    );
  }

  Widget _statItem(String value, String label) {
    return Expanded(
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 5),
        padding: const EdgeInsets.symmetric(vertical: 15),
        decoration: BoxDecoration(
          color: const Color(0xFF1E1E1E),
          borderRadius: BorderRadius.circular(15),
          border: Border.all(color: Colors.white10),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: const TextStyle(
                color: Color(0xFFD4AF37),
                fontSize: 22,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 5),
            Text(label, style: const TextStyle(color: Colors.white54)),
          ],
        ),
      ),
    );
  }

  Widget _buildPlanCard() {
    return Container(
      margin: const EdgeInsets.fromLTRB(18, 10, 18, 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF1E1E1E),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFD4AF37).withOpacity(0.35)),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.workspace_premium_outlined,
            color: Color(0xFFD4AF37),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'الباقة الحالية',
                  style: TextStyle(color: Colors.white54, fontSize: 12),
                ),
                const SizedBox(height: 3),
                Text(
                  _planName,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
          ),
          TextButton(
            onPressed: () => Get.to(() => ArhaboSubscriptionsPage()),
            child: const Text(
              'إدارة',
              style: TextStyle(color: Color(0xFFD4AF37)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSettingsList() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 18),
      child: Column(
        children: [
          _settingsTile(
            'تعديل الملف الشخصي',
            Icons.person_outline,
            onTap: _showEditProfileSheet,
          ),
          _settingsTile(
            'الاشتراكات',
            Icons.payment_outlined,
            onTap: () => Get.to(() => ArhaboSubscriptionsPage()),
          ),
          _settingsTile('تحديث البيانات', Icons.refresh, onTap: _loadProfile),
          _settingsTile(
            'مركز المساعدة',
            Icons.help_outline,
            onTap: () {
              _showSnack('مركز المساعدة قريبا');
            },
          ),
          const Divider(color: Colors.white10, height: 30),
          _settingsTile(
            'تسجيل الخروج',
            Icons.logout,
            isExit: true,
            onTap: _signOut,
          ),
          SizedBox(height: 60),
        ],
      ),
    );
  }

  Widget _settingsTile(
    String title,
    IconData icon, {
    bool isExit = false,
    VoidCallback? onTap,
  }) {
    return FadeInLeft(
      child: Container(
        margin: const EdgeInsets.only(bottom: 10),
        decoration: BoxDecoration(
          color: const Color(0xFF1E1E1E),
          borderRadius: BorderRadius.circular(15),
        ),
        child: ListTile(
          leading: Icon(
            icon,
            color: isExit ? Colors.redAccent : const Color(0xFFD4AF37),
          ),
          title: Text(
            title,
            style: TextStyle(color: isExit ? Colors.redAccent : Colors.white),
          ),
          trailing: Icon(Icons.chevron_left, color: Colors.grey[600]),
          onTap: onTap,
        ),
      ),
    );
  }

  Widget _input(TextEditingController controller, String hint, IconData icon) {
    return TextField(
      controller: controller,
      style: const TextStyle(color: Colors.white),
      decoration: InputDecoration(
        prefixIcon: Icon(icon, color: const Color(0xFFD4AF37)),
        hintText: hint,
        hintStyle: const TextStyle(color: Colors.white38),
        filled: true,
        fillColor: Colors.white.withOpacity(0.05),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: BorderSide.none,
        ),
      ),
    );
  }
}

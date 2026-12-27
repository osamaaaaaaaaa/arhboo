// ignore_for_file: use_key_in_widget_constructors, library_private_types_in_public_api

import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:animate_do/animate_do.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../Services/invitation_service.dart';

class GuestsManagementPage extends StatefulWidget {
  const GuestsManagementPage({super.key});

  @override
  _GuestsManagementPageState createState() => _GuestsManagementPageState();
}

class _GuestsManagementPageState extends State<GuestsManagementPage> {
  final supabase = Supabase.instance.client;
  final InvitationService _invitationService = InvitationService();

  bool _isLoading = true;
  bool _isSaving = false;

  String _selectedFilter = 'الكل';

  List<Map<String, dynamic>> _events = [];
  String? _selectedEventId;
  String? _eventTitle;

  List<Map<String, dynamic>> _guests = [];

  String get _userId {
    final user = supabase.auth.currentUser;
    if (user == null) {
      throw Exception('المستخدم غير مسجل دخول');
    }
    return user.id;
  }

  @override
  void initState() {
    super.initState();
    _loadPage();
  }

  Future<void> _loadPage() async {
    try {
      setState(() => _isLoading = true);

      await _loadEvents();

      if (_selectedEventId != null) {
        await _loadGuests();
      } else {
        _guests = [];
      }
    } catch (e) {
      _showError('تعذر تحميل البيانات: $e');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _loadEvents() async {
    final response = await supabase
        .from('events')
        .select('id, title, starts_at, status, created_at')
        .eq('owner_user_id', _userId)
        .order('created_at', ascending: false);

    _events = List<Map<String, dynamic>>.from(response);

    if (_events.isNotEmpty && _selectedEventId == null) {
      _selectedEventId = _events.first['id'] as String;
      _eventTitle = (_events.first['title'] ?? 'إدارة المدعوين').toString();
    }
  }

  Future<void> _loadGuests() async {
    if (_selectedEventId == null) {
      _guests = [];
      return;
    }

    final response = await supabase
        .from('event_guests')
        .select()
        .eq('event_id', _selectedEventId!)
        .order('created_at', ascending: false);

    _guests = List<Map<String, dynamic>>.from(response);
  }

  List<Map<String, dynamic>> get _filteredGuests {
    switch (_selectedFilter) {
      case 'تم التأكيد':
        return _guests.where((g) => g['rsvp_status'] == 'confirmed').toList();
      case 'لم يتم الرد':
        return _guests.where((g) => g['rsvp_status'] == 'pending').toList();
      case 'المعتذرون':
        return _guests.where((g) => g['rsvp_status'] == 'declined').toList();
      default:
        return _guests;
    }
  }

  int get _allCount => _guests.length;
  int get _confirmedCount =>
      _guests.where((g) => g['rsvp_status'] == 'confirmed').length;
  int get _declinedCount =>
      _guests.where((g) => g['rsvp_status'] == 'declined').length;
  int get _pendingCount =>
      _guests.where((g) => g['rsvp_status'] == 'pending').length;

  void _showError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.redAccent),
    );
  }

  void _showSuccess(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.green),
    );
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'confirmed':
        return 'تم التأكيد';
      case 'declined':
        return 'معتذر';
      case 'pending':
      default:
        return 'بانتظار الرد';
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'confirmed':
        return Colors.green;
      case 'declined':
        return Colors.redAccent;
      case 'pending':
      default:
        return Colors.orangeAccent;
    }
  }

  String _normalizePhone(String value) {
    return value.replaceAll(' ', '').replaceAll('-', '').trim();
  }

  Future<void> _syncContactForGuest({
    required String guestId,
    required String? contactId,
    required String fullName,
    required String phone,
    required String? email,
  }) async {
    final normalizedPhone = _normalizePhone(phone);

    if (contactId != null && contactId.isNotEmpty) {
      await supabase
          .from('contacts')
          .update({
            'full_name': fullName,
            'phone': normalizedPhone,
            'email': email,
            'updated_at': DateTime.now().toIso8601String(),
          })
          .eq('id', contactId);
      return;
    }

    final existing = await supabase
        .from('contacts')
        .select('id')
        .eq('owner_user_id', _userId)
        .eq('phone', normalizedPhone)
        .maybeSingle();

    String finalContactId;

    if (existing != null) {
      finalContactId = existing['id'] as String;
      await supabase
          .from('contacts')
          .update({
            'full_name': fullName,
            'email': email,
            'updated_at': DateTime.now().toIso8601String(),
          })
          .eq('id', finalContactId);
    } else {
      final inserted = await supabase
          .from('contacts')
          .insert({
            'owner_user_id': _userId,
            'full_name': fullName,
            'phone': normalizedPhone,
            'email': email,
            'notes': null,
            'tags': <String>[],
            'metadata': {'source': 'guest_management'},
          })
          .select('id')
          .single();

      finalContactId = inserted['id'] as String;
    }

    await supabase
        .from('event_guests')
        .update({
          'contact_id': finalContactId,
          'updated_at': DateTime.now().toIso8601String(),
        })
        .eq('id', guestId);
  }

  Future<void> _updateGuest({
    required String guestId,
    required String? contactId,
    required String fullName,
    required String phone,
    required String? email,
    required int companionsAllowed,
  }) async {
    final normalizedPhone = _normalizePhone(phone);

    await supabase
        .from('event_guests')
        .update({
          'full_name': fullName,
          'phone': normalizedPhone,
          'email': email,
          'companions_allowed': companionsAllowed,
          'updated_at': DateTime.now().toIso8601String(),
        })
        .eq('id', guestId);

    await _syncContactForGuest(
      guestId: guestId,
      contactId: contactId,
      fullName: fullName,
      phone: normalizedPhone,
      email: email,
    );

    await _loadGuests();
    if (mounted) setState(() {});
  }

  Future<void> _addGuest({
    required String fullName,
    required String phone,
    required String? email,
    required int companionsAllowed,
  }) async {
    if (_selectedEventId == null) {
      throw Exception('اختر مناسبة أولًا');
    }

    final normalizedPhone = _normalizePhone(phone);

    final existingContact = await supabase
        .from('contacts')
        .select('id')
        .eq('owner_user_id', _userId)
        .eq('phone', normalizedPhone)
        .maybeSingle();

    String contactId;

    if (existingContact != null) {
      contactId = existingContact['id'] as String;
      await supabase
          .from('contacts')
          .update({
            'full_name': fullName,
            'email': email,
            'updated_at': DateTime.now().toIso8601String(),
          })
          .eq('id', contactId);
    } else {
      final insertedContact = await supabase
          .from('contacts')
          .insert({
            'owner_user_id': _userId,
            'full_name': fullName,
            'phone': normalizedPhone,
            'email': email,
            'notes': null,
            'tags': <String>[],
            'metadata': {'source': 'guest_management_add'},
          })
          .select('id')
          .single();

      contactId = insertedContact['id'] as String;
    }

    final qrCode =
        'ARH-${List.generate(8, (_) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Random().nextInt(32)]).join()}';
    final inviteUrl = _invitationService.buildPersonalInviteUrl(qrCode);

    await supabase.from('event_guests').insert({
      'event_id': _selectedEventId,
      'owner_user_id': _userId,
      'contact_id': contactId,
      'full_name': fullName,
      'phone': normalizedPhone,
      'email': email,
      'guest_status': 'pending',
      'rsvp_status': 'pending',
      'companions_allowed': companionsAllowed,
      'companions_confirmed': 0,
      'qr_code': qrCode,
      'invitation_url': inviteUrl,
      'metadata': {'source': 'guest_management_add'},
    });

    await _loadGuests();
    if (mounted) setState(() {});
  }

  Future<void> _deleteGuest(String guestId) async {
    await supabase.from('event_guests').delete().eq('id', guestId);
    await _loadGuests();
    if (mounted) setState(() {});
  }

  Future<void> _logInviteSend(Map<String, dynamic> guest) async {
    if (_selectedEventId == null) {
      throw Exception('اختر مناسبة أولًا');
    }

    final qrCode = (guest['qr_code'] ?? '').toString().trim();
    final inviteUrl = (guest['invitation_url'] ?? '').toString().trim().isNotEmpty
        ? guest['invitation_url'].toString().trim()
        : _invitationService.buildPersonalInviteUrl(qrCode);

    final guestName = (guest['full_name'] ?? 'ضيفنا الكريم').toString();
    final phone = (guest['phone'] ?? '').toString();

    final launched = await _invitationService.shareGuestViaWhatsApp(
      phone: phone,
      guestName: guestName,
      eventTitle: _eventTitle ?? 'مناسبتنا',
      inviteUrl: inviteUrl,
    );

    if (!launched) {
      await Clipboard.setData(ClipboardData(text: inviteUrl));
      _showSuccess('تم نسخ الرابط الخاص بالمدعو ($guestName) لإرساله');
      return;
    }

    _showSuccess('تم فتح واتساب برسالة الدعوة ورابط المدعو الخاص');
  }

  void _showEventsPicker() {
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF1E1E1E),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (context) {
        return Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 50,
                height: 5,
                decoration: BoxDecoration(
                  color: Colors.grey,
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
              const SizedBox(height: 20),
              const Text(
                'اختر المناسبة',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  fontFamily: 'Tajawal',
                ),
              ),
              const SizedBox(height: 20),
              if (_events.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 20),
                  child: Text(
                    'لا توجد مناسبات متاحة',
                    style: TextStyle(color: Colors.white54),
                  ),
                )
              else
                Flexible(
                  child: ListView.builder(
                    shrinkWrap: true,
                    itemCount: _events.length,
                    itemBuilder: (context, index) {
                      final event = _events[index];
                      final eventId = event['id'] as String;
                      final title = (event['title'] ?? 'مناسبة').toString();
                      final selected = _selectedEventId == eventId;

                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.03),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: selected
                                ? const Color(0xFFD4AF37)
                                : Colors.white12,
                          ),
                        ),
                        child: ListTile(
                          leading: const CircleAvatar(
                            backgroundColor: Color(0xFFD4AF37),
                            child: Icon(
                              Icons.celebration_outlined,
                              color: Colors.black,
                            ),
                          ),
                          title: Text(
                            title,
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          trailing: selected
                              ? const Icon(
                                  Icons.check_circle,
                                  color: Color(0xFFD4AF37),
                                )
                              : null,
                          onTap: () async {
                            Navigator.pop(context);

                            setState(() {
                              _selectedEventId = eventId;
                              _eventTitle = title;
                              _selectedFilter = 'الكل';
                            });

                            try {
                              setState(() => _isLoading = true);
                              await _loadGuests();
                            } catch (e) {
                              _showError('تعذر تحميل المدعوين: $e');
                            } finally {
                              if (mounted) setState(() => _isLoading = false);
                            }
                          },
                        ),
                      );
                    },
                  ),
                ),
            ],
          ),
        );
      },
    );
  }

  void _showAddGuestSheet() {
    final nameController = TextEditingController();
    final phoneController = TextEditingController();
    final emailController = TextEditingController();
    int companionsAllowed = 0;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF1E1E1E),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(25)),
      ),
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: EdgeInsets.only(
                left: 20,
                right: 20,
                top: 20,
                bottom: MediaQuery.of(context).viewInsets.bottom + 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 50,
                      height: 5,
                      decoration: BoxDecoration(
                        color: Colors.grey,
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    const SizedBox(height: 20),
                    const Text(
                      'إضافة ضيف جديد',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        fontFamily: 'Tajawal',
                      ),
                    ),
                    const SizedBox(height: 20),
                    _inputField(
                      controller: nameController,
                      hint: 'اسم الضيف',
                      icon: Icons.person_outline,
                    ),
                    const SizedBox(height: 12),
                    _inputField(
                      controller: phoneController,
                      hint: 'رقم الجوال',
                      icon: Icons.phone_outlined,
                      keyboardType: TextInputType.phone,
                    ),
                    const SizedBox(height: 12),
                    _inputField(
                      controller: emailController,
                      hint: 'البريد الإلكتروني - اختياري',
                      icon: Icons.email_outlined,
                      keyboardType: TextInputType.emailAddress,
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        const Expanded(
                          child: Text(
                            'عدد المرافقين المسموح',
                            style: TextStyle(color: Colors.white70),
                          ),
                        ),
                        _counterBtn(Icons.remove, () {
                          if (companionsAllowed == 0) return;
                          setModalState(() => companionsAllowed--);
                        }),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: Text(
                            '$companionsAllowed',
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                        _counterBtn(
                          Icons.add,
                          () => setModalState(() => companionsAllowed++),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      height: 52,
                      child: ElevatedButton(
                        onPressed: _isSaving
                            ? null
                            : () async {
                                final name = nameController.text.trim();
                                final phone = phoneController.text.trim();
                                final email = emailController.text.trim();

                                if (name.isEmpty) {
                                  _showError('اكتب اسم الضيف');
                                  return;
                                }
                                if (phone.isEmpty) {
                                  _showError('اكتب رقم الجوال');
                                  return;
                                }

                                try {
                                  setState(() => _isSaving = true);

                                  await _addGuest(
                                    fullName: name,
                                    phone: phone,
                                    email: email.isEmpty ? null : email,
                                    companionsAllowed: companionsAllowed,
                                  );

                                  if (mounted) Navigator.pop(context);
                                  _showSuccess('تمت إضافة الضيف');
                                } catch (e) {
                                  _showError('تعذر إضافة الضيف: $e');
                                } finally {
                                  if (mounted) {
                                    setState(() => _isSaving = false);
                                  }
                                }
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFD4AF37),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        child: const Text(
                          'حفظ',
                          style: TextStyle(
                            color: Colors.black,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  void _showEditGuestSheet(Map<String, dynamic> guest) {
    final nameController = TextEditingController(
      text: (guest['full_name'] ?? '').toString(),
    );
    final phoneController = TextEditingController(
      text: (guest['phone'] ?? '').toString(),
    );
    final emailController = TextEditingController(
      text: (guest['email'] ?? '').toString(),
    );

    int companionsAllowed = (guest['companions_allowed'] ?? 0) as int;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF1E1E1E),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(25)),
      ),
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: EdgeInsets.only(
                left: 20,
                right: 20,
                top: 20,
                bottom: MediaQuery.of(context).viewInsets.bottom + 20,
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 50,
                      height: 5,
                      decoration: BoxDecoration(
                        color: Colors.grey,
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    const SizedBox(height: 20),
                    const Text(
                      'تعديل بيانات الضيف',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        fontFamily: 'Tajawal',
                      ),
                    ),
                    const SizedBox(height: 20),
                    _inputField(
                      controller: nameController,
                      hint: 'اسم الضيف',
                      icon: Icons.person_outline,
                    ),
                    const SizedBox(height: 12),
                    _inputField(
                      controller: phoneController,
                      hint: 'رقم الجوال',
                      icon: Icons.phone_outlined,
                      keyboardType: TextInputType.phone,
                    ),
                    const SizedBox(height: 12),
                    _inputField(
                      controller: emailController,
                      hint: 'البريد الإلكتروني',
                      icon: Icons.email_outlined,
                      keyboardType: TextInputType.emailAddress,
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        const Expanded(
                          child: Text(
                            'عدد المرافقين المسموح',
                            style: TextStyle(color: Colors.white70),
                          ),
                        ),
                        _counterBtn(Icons.remove, () {
                          if (companionsAllowed == 0) return;
                          setModalState(() => companionsAllowed--);
                        }),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: Text(
                            '$companionsAllowed',
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                        _counterBtn(
                          Icons.add,
                          () => setModalState(() => companionsAllowed++),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      height: 52,
                      child: ElevatedButton(
                        onPressed: _isSaving
                            ? null
                            : () async {
                                final name = nameController.text.trim();
                                final phone = phoneController.text.trim();
                                final email = emailController.text.trim();

                                if (name.isEmpty) {
                                  _showError('اكتب اسم الضيف');
                                  return;
                                }
                                if (phone.isEmpty) {
                                  _showError('اكتب رقم الجوال');
                                  return;
                                }

                                try {
                                  setState(() => _isSaving = true);

                                  await _updateGuest(
                                    guestId: guest['id'] as String,
                                    contactId: guest['contact_id'] as String?,
                                    fullName: name,
                                    phone: phone,
                                    email: email.isEmpty ? null : email,
                                    companionsAllowed: companionsAllowed,
                                  );

                                  if (mounted) Navigator.pop(context);
                                  _showSuccess('تم تحديث بيانات الضيف');
                                } catch (e) {
                                  _showError('تعذر تحديث الضيف: $e');
                                } finally {
                                  if (mounted) {
                                    setState(() => _isSaving = false);
                                  }
                                }
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFD4AF37),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        child: const Text(
                          'حفظ التعديلات',
                          style: TextStyle(
                            color: Colors.black,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextButton(
                      onPressed: _isSaving
                          ? null
                          : () async {
                              final confirmed = await showDialog<bool>(
                                context: context,
                                builder: (context) => AlertDialog(
                                  backgroundColor: const Color(0xFF1E1E1E),
                                  title: const Text(
                                    'حذف الضيف؟',
                                    style: TextStyle(color: Colors.white),
                                  ),
                                  content: const Text(
                                    'هل أنت متأكد من حذف هذا الضيف من المناسبة؟',
                                    style: TextStyle(color: Colors.white70),
                                  ),
                                  actions: [
                                    TextButton(
                                      onPressed: () =>
                                          Navigator.pop(context, false),
                                      child: const Text('إلغاء'),
                                    ),
                                    TextButton(
                                      onPressed: () =>
                                          Navigator.pop(context, true),
                                      child: const Text(
                                        'حذف',
                                        style: TextStyle(
                                          color: Colors.redAccent,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              );

                              if (confirmed != true) return;

                              try {
                                setState(() => _isSaving = true);
                                await _deleteGuest(guest['id'] as String);
                                if (mounted) Navigator.pop(context);
                                _showSuccess('تم حذف الضيف');
                              } catch (e) {
                                _showError('تعذر حذف الضيف: $e');
                              } finally {
                                if (mounted) {
                                  setState(() => _isSaving = false);
                                }
                              }
                            },
                      child: const Text(
                        'حذف الضيف',
                        style: TextStyle(color: Colors.redAccent),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _inputField({
    required TextEditingController controller,
    required String hint,
    required IconData icon,
    TextInputType keyboardType = TextInputType.text,
  }) {
    return TextField(
      controller: controller,
      keyboardType: keyboardType,
      style: const TextStyle(color: Colors.white),
      decoration: InputDecoration(
        hintText: hint,
        hintStyle: TextStyle(color: Colors.grey[500]),
        prefixIcon: Icon(icon, color: const Color(0xFFD4AF37)),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(15),
          borderSide: BorderSide.none,
        ),
        filled: true,
        fillColor: Colors.white.withOpacity(0.05),
      ),
    );
  }

  Widget _counterBtn(IconData icon, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: const Color(0xFFD4AF37)),
        ),
        child: Icon(icon, color: const Color(0xFFD4AF37), size: 16),
      ),
    );
  }

  Widget _buildEventSelector() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 10, 20, 0),
      child: InkWell(
        onTap: _showEventsPicker,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFF1E1E1E),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: const Color(0xFFD4AF37).withOpacity(0.25),
            ),
          ),
          child: Row(
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: const Color(0xFFD4AF37).withOpacity(0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.event_outlined,
                  color: Color(0xFFD4AF37),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'المناسبة المختارة',
                      style: TextStyle(color: Colors.white54, fontSize: 12),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _eventTitle ?? 'اختر المناسبة',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 15,
                        fontWeight: FontWeight.bold,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const Icon(
                Icons.keyboard_arrow_down_rounded,
                color: Color(0xFFD4AF37),
                size: 28,
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF121212),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.white),
        title: Text(
          _eventTitle ?? 'إدارة المدعوين',
          style: const TextStyle(
            fontFamily: 'Tajawal',
            fontWeight: FontWeight.bold,
            color: Colors.white,
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: Color(0xFFD4AF37)),
            onPressed: _isLoading ? null : _loadPage,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: Color(0xFFD4AF37)),
            )
          : Column(
              children: [
                _buildEventSelector(),
                _buildSummaryCards(),
                _buildFilterChips(),
                Expanded(
                  child: _selectedEventId == null
                      ? const Center(
                          child: Text(
                            'اختر مناسبة أولاً',
                            style: TextStyle(color: Colors.white54),
                          ),
                        )
                      : _filteredGuests.isEmpty
                      ? const Center(
                          child: Text(
                            'لا يوجد مدعوون في هذه المناسبة',
                            style: TextStyle(color: Colors.white54),
                          ),
                        )
                      : ListView.builder(
                          padding: const EdgeInsets.symmetric(horizontal: 20),
                          itemCount: _filteredGuests.length,
                          itemBuilder: (context, index) =>
                              _buildGuestCard(_filteredGuests[index], index),
                        ),
                ),
              ],
            ),
      floatingActionButton: FloatingActionButton(
        backgroundColor: const Color(0xFFD4AF37),
        onPressed: _selectedEventId == null ? null : _showAddGuestSheet,
        child: const Icon(Icons.person_add_alt_1, color: Colors.black),
      ),
    );
  }

  Widget _buildSummaryCards() {
    return FadeInDown(
      child: Container(
        height: 100,
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: ListView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 20),
          children: [
            _statBox("الكل", "$_allCount", Colors.grey),
            _statBox("أكدوا", "$_confirmedCount", Colors.green),
            _statBox("اعتذروا", "$_declinedCount", Colors.redAccent),
            _statBox("بانتظار", "$_pendingCount", Colors.orangeAccent),
          ],
        ),
      ),
    );
  }

  Widget _statBox(String title, String count, Color color) {
    return Container(
      width: 100,
      margin: const EdgeInsets.only(left: 10),
      decoration: BoxDecoration(
        color: const Color(0xFF1E1E1E),
        borderRadius: BorderRadius.circular(15),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            count,
            style: TextStyle(
              color: color,
              fontSize: 20,
              fontWeight: FontWeight.bold,
            ),
          ),
          Text(
            title,
            style: const TextStyle(color: Colors.white70, fontSize: 12),
          ),
        ],
      ),
    );
  }

  Widget _buildFilterChips() {
    final filters = ["الكل", "تم التأكيد", "لم يتم الرد", "المعتذرون"];

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 20),
        child: Row(
          children: filters.map((filter) {
            final selected = filter == _selectedFilter;

            return Container(
              margin: const EdgeInsets.only(left: 8),
              child: ChoiceChip(
                label: Text(filter),
                selected: selected,
                onSelected: (_) {
                  setState(() => _selectedFilter = filter);
                },
                selectedColor: const Color(0xFFD4AF37),
                backgroundColor: Colors.grey.shade800,
                labelStyle: TextStyle(
                  color: selected ? Colors.black : Colors.white,
                  fontWeight: FontWeight.w600,
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  Widget _buildGuestCard(Map<String, dynamic> guest, int index) {
    final status = (guest['rsvp_status'] ?? 'pending').toString();
    final statusColor = _statusColor(status);
    final statusLabel = _statusLabel(status);

    final fullName = (guest['full_name'] ?? '-').toString();
    final phone = (guest['phone'] ?? '-').toString();
    final companions = (guest['companions_allowed'] ?? 0).toString();

    return FadeInUp(
      delay: Duration(milliseconds: index * 50),
      child: Container(
        margin: const EdgeInsets.only(bottom: 15),
        padding: const EdgeInsets.all(15),
        decoration: BoxDecoration(
          color: const Color(0xFF1E1E1E),
          borderRadius: BorderRadius.circular(18),
        ),
        child: Row(
          children: [
            Container(
              width: 4,
              height: 60,
              decoration: BoxDecoration(
                color: statusColor,
                borderRadius: BorderRadius.circular(10),
              ),
            ),
            const SizedBox(width: 15),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    fullName,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    "$phone • مرافقين: $companions",
                    style: const TextStyle(color: Colors.grey, fontSize: 13),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    statusLabel,
                    style: TextStyle(
                      color: statusColor,
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
            _quickActionButton(Icons.message_outlined, Colors.green, () async {
              try {
                await _logInviteSend(guest);
              } catch (e) {
                _showError('تعذر تسجيل الإرسال: $e');
              }
            }),
            const SizedBox(width: 10),
            _quickActionButton(
              Icons.edit_outlined,
              Colors.blue,
              () => _showEditGuestSheet(guest),
            ),
          ],
        ),
      ),
    );
  }

  Widget _quickActionButton(IconData icon, Color color, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, color: color, size: 20),
      ),
    );
  }
}

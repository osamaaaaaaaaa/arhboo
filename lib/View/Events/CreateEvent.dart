import 'dart:developer';

import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:animate_do/animate_do.dart';
import 'package:confetti/confetti.dart';
import 'package:flutter_contacts/flutter_contacts.dart';
import 'package:google_fonts/google_fonts.dart';

import '../../Services/invitation_service.dart';

enum InviteType { basic, rsvpOnly, qrOnly, rsvpQr }

class ArhaboCreateEventPage extends StatefulWidget {
  const ArhaboCreateEventPage({super.key});

  @override
  State<ArhaboCreateEventPage> createState() => _ArhaboCreateEventPageState();
}

class _ArhaboCreateEventPageState extends State<ArhaboCreateEventPage> {
  final supabase = Supabase.instance.client;
  final InvitationService _invitationService = InvitationService();
  final PageController _pageController = PageController();
  late final ConfettiController _confettiController;

  int _currentStep = 0;
  bool _isLoading = false;
  bool _isBootstrapping = true;
  String _submitStatus = '';

  // Step 1: templates
  List<Map<String, dynamic>> _templates = [];
  String? _selectedTemplateId;

  // Step 2: event info
  final TextEditingController _titleController = TextEditingController();
  final TextEditingController _eventTypeController = TextEditingController();
  final TextEditingController _descriptionController = TextEditingController();
  final TextEditingController _locationNameController = TextEditingController();
  final TextEditingController _locationAddressController =
      TextEditingController();
  final TextEditingController _customMessageController =
      TextEditingController();

  DateTime? _startsAt;
  DateTime? _endsAt;

  // Step 3: invite type from plan
  List<InviteType> _allowedInviteTypes = [];
  InviteType? _selectedInviteType;
  String? _activePlanName;

  // Step 4: guests
  final TextEditingController _guestSearchController = TextEditingController();
  final TextEditingController _manualGuestNameController =
      TextEditingController();
  final TextEditingController _manualGuestPhoneController =
      TextEditingController();
  final TextEditingController _manualGuestEmailController =
      TextEditingController();

  List<Contact> _phoneContacts = [];
  List<Contact> _filteredPhoneContacts = [];
  bool _contactsPermissionDenied = false;

  // selected guests
  List<Map<String, dynamic>> _selectedGuests = [];

  // Step 5: assistants
  final TextEditingController _assistantPhoneController =
      TextEditingController();
  List<Map<String, dynamic>> _acceptedAssistants = [];
  List<Map<String, dynamic>> _selectedAssistants = [];

  // Runtime/result
  int _sentInvitesCount = 0;
  int _failedInvitesCount = 0;

  String get _userId {
    final user = supabase.auth.currentUser;
    if (user == null) {
      throw Exception('المستخدم غير مسجل دخول');
    }
    return user.id;
  }

  int get totalInvited => _selectedGuests.length;

  int get totalSubGuests => _selectedGuests.fold<int>(
    0,
    (sum, item) => sum + ((item['companions_allowed'] ?? 0) as int),
  );

  int get grandTotal => totalInvited + totalSubGuests;

  Map<String, dynamic>? get _selectedTemplate {
    if (_selectedTemplateId == null) return null;
    return _templates.cast<Map<String, dynamic>?>().firstWhere(
      (template) => template?['id'] == _selectedTemplateId,
      orElse: () => null,
    );
  }

  @override
  void initState() {
    super.initState();
    _confettiController = ConfettiController(
      duration: const Duration(seconds: 2),
    );
    _guestSearchController.addListener(_filterPhoneContacts);
    _bootstrap();
  }

  @override
  void dispose() {
    _pageController.dispose();
    _confettiController.dispose();

    _titleController.dispose();
    _eventTypeController.dispose();
    _descriptionController.dispose();
    _locationNameController.dispose();
    _locationAddressController.dispose();
    _customMessageController.dispose();

    _guestSearchController.dispose();
    _manualGuestNameController.dispose();
    _manualGuestPhoneController.dispose();
    _manualGuestEmailController.dispose();

    _assistantPhoneController.dispose();
    super.dispose();
  }

  Future<void> _bootstrap() async {
    try {
      setState(() => _isBootstrapping = true);

      await Future.wait([
        _loadTemplates(),
        _loadAcceptedAssistants(),
        _loadUserPlanAndInviteTypes(),
        _loadPhoneContacts(),
      ]);
    } catch (e) {
      _showError('حصل خطأ أثناء تحميل البيانات: $e');
    } finally {
      if (mounted) setState(() => _isBootstrapping = false);
    }
  }

  Future<void> _loadTemplates() async {
    final userId = _userId;

    final response = await supabase
        .from('event_templates')
        .select()
        .eq('is_active', true)
        .or('owner_user_id.eq.$userId,is_public.eq.true')
        .order('created_at', ascending: false);

    _templates = List<Map<String, dynamic>>.from(response);

    if (_templates.isNotEmpty && _selectedTemplateId == null) {
      _selectedTemplateId = _templates.first['id'] as String;
    }

    if (mounted) setState(() {});
  }

  Future<void> _loadAcceptedAssistants() async {
    final response = await supabase
        .from('owner_assistants')
        .select(
          'id, assistant_user_id, notes, profiles!owner_assistants_assistant_user_id_fkey(id, full_name, phone, email, avatar_url)',
        )
        .eq('owner_user_id', _userId)
        .eq('status', 'accepted')
        .order('created_at', ascending: false);

    _acceptedAssistants = List<Map<String, dynamic>>.from(response);

    if (mounted) setState(() {});
  }

  Future<void> _loadUserPlanAndInviteTypes() async {
    final subscription = await supabase
        .from('user_subscriptions')
        .select(
          'id, plan_id, status, ends_at, subscription_plans!user_subscriptions_plan_id_fkey(id, code, name, metadata, can_use_checkin)',
        )
        .eq('user_id', _userId)
        .inFilter('status', ['active', 'trialing'])
        .order('created_at', ascending: false)
        .limit(1)
        .maybeSingle();

    if (subscription == null) {
      _allowedInviteTypes = [InviteType.basic];
      _selectedInviteType = InviteType.basic;
      _activePlanName = 'بدون باقة / افتراضي';
      return;
    }

    final plan = Map<String, dynamic>.from(
      subscription['subscription_plans'] as Map,
    );
    _activePlanName = (plan['name'] ?? 'الباقة الحالية').toString();

    final metadata = (plan['metadata'] as Map?)?.cast<String, dynamic>() ?? {};
    final allowed =
        (metadata['allowed_invite_types'] as List?)
            ?.map((e) => e.toString())
            .toList() ??
        ['basic'];

    _allowedInviteTypes = allowed
        .map(_inviteTypeFromString)
        .whereType<InviteType>()
        .toList();

    if (_allowedInviteTypes.isEmpty) {
      _allowedInviteTypes = [InviteType.basic];
    }

    _selectedInviteType = _allowedInviteTypes.first;
  }

  InviteType? _inviteTypeFromString(String value) {
    switch (value) {
      case 'basic':
        return InviteType.basic;
      case 'rsvp_only':
        return InviteType.rsvpOnly;
      case 'qr_only':
        return InviteType.qrOnly;
      case 'rsvp_qr':
        return InviteType.rsvpQr;
      default:
        return null;
    }
  }

  String _inviteTypeToString(InviteType type) {
    switch (type) {
      case InviteType.basic:
        return 'basic';
      case InviteType.rsvpOnly:
        return 'rsvp_only';
      case InviteType.qrOnly:
        return 'qr_only';
      case InviteType.rsvpQr:
        return 'rsvp_qr';
    }
  }

  String _inviteTypeTitle(InviteType type) {
    switch (type) {
      case InviteType.basic:
        return 'دعوة بدون قبول واعتذار وبدون كود دخول';
      case InviteType.rsvpOnly:
        return 'دعوة مع قبول واعتذار فقط';
      case InviteType.qrOnly:
        return 'دعوة مع كود دخول فقط';
      case InviteType.rsvpQr:
        return 'دعوة مع قبول واعتذار وكود دخول';
    }
  }

  IconData _inviteTypeIcon(InviteType type) {
    switch (type) {
      case InviteType.basic:
        return Icons.description_outlined;
      case InviteType.rsvpOnly:
        return Icons.how_to_reg_outlined;
      case InviteType.qrOnly:
        return Icons.qr_code_2_outlined;
      case InviteType.rsvpQr:
        return Icons.verified_user_outlined;
    }
  }

  bool get _requiresRsvp {
    switch (_selectedInviteType) {
      case InviteType.rsvpOnly:
      case InviteType.rsvpQr:
        return true;
      default:
        return false;
    }
  }

  bool get _qrEnabled {
    switch (_selectedInviteType) {
      case InviteType.qrOnly:
      case InviteType.rsvpQr:
        return true;
      default:
        return false;
    }
  }

  bool get _checkinEnabled {
    switch (_selectedInviteType) {
      case InviteType.qrOnly:
      case InviteType.rsvpQr:
        return true;
      default:
        return false;
    }
  }

  Future<void> _loadPhoneContacts() async {
    final status = await FlutterContacts.permissions.request(
      PermissionType.read,
    );

    if (status != PermissionStatus.granted &&
        status != PermissionStatus.limited) {
      _contactsPermissionDenied = true;
      _phoneContacts = [];
      _filteredPhoneContacts = [];
      if (mounted) setState(() {});
      return;
    }

    _contactsPermissionDenied = false;

    final contacts = await FlutterContacts.getAll(
      properties: {
        ContactProperty.name,
        ContactProperty.phone,
        ContactProperty.email,
      },
    );

    contacts.removeWhere((c) => c.phones.isEmpty);

    _phoneContacts = contacts;
    _filteredPhoneContacts = List<Contact>.from(contacts);

    if (mounted) setState(() {});
  }

  void _filterPhoneContacts() {
    final q = _guestSearchController.text.trim().toLowerCase();

    setState(() {
      if (q.isEmpty) {
        _filteredPhoneContacts = List<Contact>.from(_phoneContacts);
      } else {
        _filteredPhoneContacts = _phoneContacts.where((c) {
          final name = c.displayName.toString().toLowerCase();
          final phones = c.phones.map((p) => p.number.toLowerCase()).join(' ');
          return name.contains(q) || phones.contains(q);
        }).toList();
      }
    });
  }

  String _normalizePhone(String value) {
    return value.replaceAll(' ', '').replaceAll('-', '').trim();
  }

  String _guestTempId() => DateTime.now().microsecondsSinceEpoch.toString();

  void _addPhoneContactGuest(Contact contact) {
    if (contact.phones.isEmpty) return;

    final phone = _normalizePhone(contact.phones.first.number);
    if (phone.isEmpty) return;

    final already = _selectedGuests.any((g) => g['phone'] == phone);
    if (already) {
      _showError('هذا الرقم مضاف بالفعل');
      return;
    }

    setState(() {
      _selectedGuests.add({
        'temp_id': _guestTempId(),
        'contact_id': null,
        'source': 'phone',
        'full_name': contact.displayName,
        'phone': phone,
        'email': contact.emails.isNotEmpty
            ? contact.emails.first.address
            : null,
        'companions_allowed': 0,
        'companions_confirmed': 0,
      });
    });
  }

  void _addManualGuest() {
    final name = _manualGuestNameController.text.trim();
    final phone = _normalizePhone(_manualGuestPhoneController.text);
    final email = _manualGuestEmailController.text.trim();

    if (name.isEmpty) {
      _showError('اكتب اسم الضيف');
      return;
    }

    if (phone.isEmpty) {
      _showError('اكتب رقم الجوال');
      return;
    }

    final already = _selectedGuests.any((g) => g['phone'] == phone);
    if (already) {
      _showError('هذا الرقم مضاف بالفعل');
      return;
    }

    setState(() {
      _selectedGuests.add({
        'temp_id': _guestTempId(),
        'contact_id': null,
        'source': 'manual',
        'full_name': name,
        'phone': phone,
        'email': email.isEmpty ? null : email,
        'companions_allowed': 0,
        'companions_confirmed': 0,
      });

      _manualGuestNameController.clear();
      _manualGuestPhoneController.clear();
      _manualGuestEmailController.clear();
    });
  }

  void _removeGuest(String tempId) {
    setState(() {
      _selectedGuests.removeWhere((g) => g['temp_id'] == tempId);
    });
  }

  void _updateGuestField(String tempId, String key, dynamic value) {
    final index = _selectedGuests.indexWhere((g) => g['temp_id'] == tempId);
    if (index == -1) return;

    setState(() {
      _selectedGuests[index][key] = value;
    });
  }

  void _changeGuestCompanions(String tempId, int delta) {
    final index = _selectedGuests.indexWhere((g) => g['temp_id'] == tempId);
    if (index == -1) return;

    final current = (_selectedGuests[index]['companions_allowed'] ?? 0) as int;
    final updated = current + delta;
    if (updated < 0) return;

    setState(() {
      _selectedGuests[index]['companions_allowed'] = updated;
      _selectedGuests[index]['companions_confirmed'] = 0;
    });
  }

  Future<void> _addAssistantByPhone() async {
    final phone = _assistantPhoneController.text.trim();
    if (phone.isEmpty) return;

    final matches = _acceptedAssistants.where((row) {
      final profile = row['profiles'] as Map<String, dynamic>?;
      final p = (profile?['phone'] ?? '').toString().trim();
      return p == phone;
    }).toList();

    if (matches.isEmpty) {
      _showError('هذا الرقم ليس ضمن المساعدين المقبولين عندك');
      return;
    }

    final match = matches.first;
    final assistantUserId = match['assistant_user_id'] as String;

    final alreadyAdded = _selectedAssistants.any(
      (a) => a['assistant_user_id'] == assistantUserId,
    );
    if (alreadyAdded) {
      _showError('المساعد مضاف بالفعل');
      return;
    }

    setState(() {
      _selectedAssistants.add(match);
      _assistantPhoneController.clear();
    });
  }

  bool _validateStep1() {
    if (_templates.isNotEmpty && _selectedTemplateId == null) {
      _showError('اختر قالب الدعوة');
      return false;
    }
    return true;
  }

  bool _validateStep2() {
    if (_titleController.text.trim().isEmpty) {
      _showError('اكتب عنوان المناسبة');
      return false;
    }

    if (_startsAt == null) {
      _showError('حدد تاريخ ووقت بداية المناسبة');
      return false;
    }

    if (_endsAt != null && _endsAt!.isBefore(_startsAt!)) {
      _showError('وقت النهاية يجب أن يكون بعد البداية');
      return false;
    }

    return true;
  }

  bool _validateStep3() {
    if (_selectedInviteType == null) {
      _showError('اختر نوع الدعوة');
      return false;
    }
    return true;
  }

  bool _validateStep4() {
    if (_selectedGuests.isEmpty) {
      _showError('أضف ضيفًا واحدًا على الأقل');
      return false;
    }

    for (final guest in _selectedGuests) {
      if ((guest['full_name'] ?? '').toString().trim().isEmpty) {
        _showError('يوجد ضيف بدون اسم');
        return false;
      }
      if ((guest['phone'] ?? '').toString().trim().isEmpty) {
        _showError('يوجد ضيف بدون رقم');
        return false;
      }
      if (!_isValidInvitePhone((guest['phone'] ?? '').toString())) {
        _showError(
          'رقم ${guest['full_name']} يجب أن يكون بصيغة دولية مثل +2010xxxxxxx',
        );
        return false;
      }
    }
    return true;
  }

  bool _isValidInvitePhone(String value) {
    final phone = _normalizePhone(value);
    return RegExp(r'^\+\d{10,15}$').hasMatch(phone);
  }

  void _nextStep() {
    if (_currentStep == 0 && !_validateStep1()) return;
    if (_currentStep == 1 && !_validateStep2()) return;
    if (_currentStep == 2 && !_validateStep3()) return;
    if (_currentStep == 3 && !_validateStep4()) return;

    if (_currentStep < 5) {
      setState(() => _currentStep++);
      _pageController.nextPage(
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeInOutQuart,
      );
    } else {
      _submitAll();
    }
  }

  void _prevStep() {
    if (_currentStep > 0) {
      setState(() => _currentStep--);
      _pageController.previousPage(
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeInOutQuart,
      );
    }
  }

  Future<void> _pickStartDateTime() async {
    final now = DateTime.now();

    final date = await showDatePicker(
      context: context,
      firstDate: now.subtract(const Duration(days: 1)),
      lastDate: DateTime(now.year + 5),
      initialDate: _startsAt ?? now,
    );
    if (date == null) return;

    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(_startsAt ?? now),
    );
    if (time == null) return;

    setState(() {
      _startsAt = DateTime(
        date.year,
        date.month,
        date.day,
        time.hour,
        time.minute,
      );
      if (_endsAt != null && _endsAt!.isBefore(_startsAt!)) {
        _endsAt = _startsAt!.add(const Duration(hours: 2));
      }
    });
  }

  Future<void> _pickEndDateTime() async {
    final base = _startsAt ?? DateTime.now();

    final date = await showDatePicker(
      context: context,
      firstDate: base.subtract(const Duration(days: 1)),
      lastDate: DateTime(base.year + 5),
      initialDate: _endsAt ?? base,
    );
    if (date == null) return;

    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(
        _endsAt ?? base.add(const Duration(hours: 2)),
      ),
    );
    if (time == null) return;

    setState(() {
      _endsAt = DateTime(
        date.year,
        date.month,
        date.day,
        time.hour,
        time.minute,
      );
    });
  }

  Future<String?> _ensureContactExists({
    required String fullName,
    required String phone,
    required String? email,
  }) async {
    final normalizedPhone = _normalizePhone(phone);

    final existing = await supabase
        .from('contacts')
        .select('id')
        .eq('owner_user_id', _userId)
        .eq('phone', normalizedPhone)
        .maybeSingle();

    if (existing != null) {
      return existing['id'] as String;
    }

    final inserted = await supabase
        .from('contacts')
        .insert({
          'owner_user_id': _userId,
          'full_name': fullName,
          'phone': normalizedPhone,
          'email': email,
          'notes': null,
          'tags': <String>[],
          'metadata': {'source': 'mobile_import'},
        })
        .select('id')
        .single();

    return inserted['id'] as String;
  }

  Future<Map<String, dynamic>> _createEvent() async {
    final payload = {
      'owner_user_id': _userId,
      'template_id': _selectedTemplateId,
      'cover_image_url': _templateImageUrl(_selectedTemplate),
      'invitation_image_url': _templateImageUrl(_selectedTemplate),
      'title': _titleController.text.trim(),
      'event_type': _eventTypeController.text.trim().isEmpty
          ? null
          : _eventTypeController.text.trim(),
      'description': _descriptionController.text.trim().isEmpty
          ? null
          : _descriptionController.text.trim(),
      'starts_at': _startsAt?.toIso8601String(),
      'ends_at': _endsAt?.toIso8601String(),
      'timezone': 'Africa/Cairo',
      'location_name': _locationNameController.text.trim().isEmpty
          ? null
          : _locationNameController.text.trim(),
      'location_address': _locationAddressController.text.trim().isEmpty
          ? null
          : _locationAddressController.text.trim(),
      'status': 'draft',
      'requires_rsvp': _requiresRsvp,
      'allows_companions': true,
      'max_companions_per_guest': 0,
      'custom_message': _customMessageController.text.trim().isEmpty
          ? null
          : _customMessageController.text.trim(),
      'qr_enabled': _qrEnabled,
      'checkin_enabled': _checkinEnabled,
      'invite_type': _inviteTypeToString(_selectedInviteType!),
      'metadata': {
        'source': 'mobile_flutter_flow',
        'plan_name': _activePlanName,
        'guest_count': totalInvited,
        'companions_count': totalSubGuests,
        'template_title': _selectedTemplateName(),
        'send_invites_on_create': true,
        'app_status': 'published',
      },
    };

    final inserted = await supabase
        .from('events')
        .insert(payload)
        .select()
        .single();

    return Map<String, dynamic>.from(inserted);
  }

  Future<List<Map<String, dynamic>>> _insertEventGuests(
    String eventId,
    String eventSlug,
  ) async {
    if (_selectedGuests.isEmpty) return [];

    final rows = <Map<String, dynamic>>[];

    for (final guest in _selectedGuests) {
      final contactId = await _ensureContactExists(
        fullName: (guest['full_name'] ?? '').toString().trim(),
        phone: (guest['phone'] ?? '').toString().trim(),
        email: guest['email']?.toString(),
      );

      rows.add({
        'event_id': eventId,
        'owner_user_id': _userId,
        'contact_id': contactId,
        'full_name': (guest['full_name'] ?? '').toString().trim(),
        'phone': (guest['phone'] ?? '').toString().trim(),
        'email': guest['email'],
        'guest_status': 'pending',
        'rsvp_status': 'pending',
        'companions_allowed': (guest['companions_allowed'] ?? 0) as int,
        'companions_confirmed': 0,
        'invitation_url': null,
        'notes': null,
        'metadata': {'source': guest['source'], 'event_slug': eventSlug},
      });
    }

    final inserted = await supabase.from('event_guests').insert(rows).select();
    return List<Map<String, dynamic>>.from(inserted);
  }

  Future<void> _insertEventCollaborators(String eventId) async {
    if (_selectedAssistants.isEmpty) return;

    final rows = _selectedAssistants.map((assistant) {
      return {
        'event_id': eventId,
        'owner_user_id': _userId,
        'assistant_user_id': assistant['assistant_user_id'],
        'can_edit_event': true,
        'can_manage_guests': true,
        'can_send_invites': true,
        'can_check_in': _checkinEnabled,
      };
    }).toList();

    await supabase.from('event_collaborators').insert(rows);
  }

  Future<void> _submitAll() async {
    try {
      setState(() {
        _isLoading = true;
        _submitStatus = 'جاري إنشاء المناسبة...';
        _sentInvitesCount = 0;
        _failedInvitesCount = 0;
      });

      final event = await _createEvent();
      final eventId = event['id'] as String;
      final eventSlug = (event['public_slug'] ?? '') as String;

      setState(() => _submitStatus = 'جاري إضافة المدعوين...');
      final insertedGuests = await _insertEventGuests(eventId, eventSlug);
      await _insertEventCollaborators(eventId);

      setState(() => _submitStatus = 'جاري إرسال الدعوات عبر واتساب...');
      await _sendInvitations(eventId, insertedGuests);

      _confettiController.play();

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            _failedInvitesCount == 0
                ? 'تم إنشاء المناسبة وإرسال $_sentInvitesCount دعوة'
                : 'تم إنشاء المناسبة. أرسلت $_sentInvitesCount وفشلت $_failedInvitesCount دعوة',
          ),
        ),
      );
      Navigator.of(context).pop({
        'created': true,
        'event_id': eventId,
        'sent_invites': _sentInvitesCount,
        'failed_invites': _failedInvitesCount,
      });
    } catch (e) {
      log(e.toString());
      _showError('فشل إنشاء المناسبة: $e');
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
          _submitStatus = '';
        });
      }
    }
  }

  Future<void> _sendInvitations(
    String eventId,
    List<Map<String, dynamic>> guests,
  ) async {
    for (final guest in guests) {
      try {
        await _invitationService.sendGuestInvitation(
          eventId: eventId,
          guestId: guest['id'] as String,
        );
        _sentInvitesCount++;
      } catch (e) {
        _failedInvitesCount++;
        log('Send invite failed for ${guest['id']}: $e');
      }

      if (mounted) {
        setState(() {
          _submitStatus =
              'تم إرسال $_sentInvitesCount من ${guests.length} دعوة...';
        });
      }
    }
  }

  String _formatDateTime(DateTime? dt) {
    if (dt == null) return 'غير محدد';
    String two(int x) => x.toString().padLeft(2, '0');
    return '${dt.year}-${two(dt.month)}-${two(dt.day)} ${two(dt.hour)}:${two(dt.minute)}';
  }

  void _showError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.redAccent),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        if (_currentStep > 0) {
          _prevStep();
        } else {
          final shouldExit = await _showExitConfirmation(context);
          if (shouldExit == true && mounted) {
            Navigator.of(context).pop();
          }
        }
      },
      child: Scaffold(
        backgroundColor: const Color(0xFF121212),
        appBar: AppBar(
          backgroundColor: Colors.transparent,
          elevation: 0,
          centerTitle: true,
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_ios, color: Color(0xFFD4AF37)),
            onPressed: _currentStep > 0
                ? _prevStep
                : () async {
                    final shouldExit = await _showExitConfirmation(context);
                    if (shouldExit == true && mounted) {
                      Navigator.of(context).pop();
                    }
                  },
          ),
          title: const Text(
            'ارحبو',
            style: TextStyle(
              color: Color(0xFFD4AF37),
              fontWeight: FontWeight.bold,
              fontSize: 22,
            ),
          ),
        ),
        body: _isBootstrapping
            ? const Center(
                child: CircularProgressIndicator(color: Color(0xFFD4AF37)),
              )
            : Stack(
                children: [
                  Column(
                    children: [
                      _buildProgressLine(),
                      Expanded(
                        child: PageView(
                          controller: _pageController,
                          physics: const NeverScrollableScrollPhysics(),
                          children: [
                            _stepSelectDesign(),
                            _stepEventInfo(),
                            _stepInviteType(),
                            _stepAddGuests(),
                            _stepAddAssistant(),
                            _stepFinalPreview(),
                          ],
                        ),
                      ),
                      _buildBottomNavbar(),
                    ],
                  ),
                  Align(
                    alignment: Alignment.topCenter,
                    child: ConfettiWidget(
                      confettiController: _confettiController,
                      blastDirectionality: BlastDirectionality.explosive,
                    ),
                  ),
                  if (_isLoading)
                    Container(
                      color: Colors.black.withOpacity(0.5),
                      child: const Center(
                        child: CircularProgressIndicator(
                          color: Color(0xFFD4AF37),
                        ),
                      ),
                    ),
                ],
              ),
      ),
    );
  }

  Widget _buildProgressLine() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
      height: 3,
      child: Row(
        children: List.generate(
          6,
          (i) => Expanded(
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 300),
              margin: const EdgeInsets.symmetric(horizontal: 2),
              decoration: BoxDecoration(
                color: i <= _currentStep
                    ? const Color(0xFFD4AF37)
                    : Colors.white10,
                borderRadius: BorderRadius.circular(20),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _stepSelectDesign() {
    return FadeInUp(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('اختر شكل الدعوة'),
            const SizedBox(height: 20),
            Expanded(
              child: _templates.isEmpty
                  ? const Center(
                      child: Text(
                        'لا توجد قوالب متاحة حالياً',
                        style: TextStyle(color: Colors.white54),
                      ),
                    )
                  : GridView.builder(
                      itemCount: _templates.length,
                      gridDelegate:
                          const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            childAspectRatio: 0.72,
                            crossAxisSpacing: 15,
                            mainAxisSpacing: 15,
                          ),
                      itemBuilder: (context, i) {
                        final item = _templates[i];
                        final id = item['id'] as String;
                        final title = (item['title'] ?? 'قالب دعوة').toString();
                        final preview = (item['preview_image_url'] ?? '')
                            .toString();

                        final isSelected = _selectedTemplateId == id;

                        return GestureDetector(
                          onTap: () => setState(() => _selectedTemplateId = id),
                          child: Container(
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: isSelected
                                    ? const Color(0xFFD4AF37)
                                    : Colors.white12,
                                width: 2,
                              ),
                              color: Colors.white.withOpacity(0.04),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Expanded(
                                  child: ClipRRect(
                                    borderRadius: const BorderRadius.vertical(
                                      top: Radius.circular(14),
                                    ),
                                    child: preview.isNotEmpty
                                        ? Image.network(
                                            preview,
                                            fit: BoxFit.cover,
                                            errorBuilder: (_, __, ___) =>
                                                Container(
                                                  color: Colors.black26,
                                                  child: const Icon(
                                                    Icons.image_outlined,
                                                    color: Color(0xFFD4AF37),
                                                    size: 40,
                                                  ),
                                                ),
                                          )
                                        : Container(
                                            color: Colors.black26,
                                            child: const Icon(
                                              Icons.image_outlined,
                                              color: Color(0xFFD4AF37),
                                              size: 40,
                                            ),
                                          ),
                                  ),
                                ),
                                Padding(
                                  padding: const EdgeInsets.all(12),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          title,
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontWeight: FontWeight.bold,
                                          ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                      if (isSelected)
                                        const Icon(
                                          Icons.check_circle,
                                          color: Color(0xFFD4AF37),
                                        ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _stepEventInfo() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(25),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _stepTitle('بيانات المناسبة'),
          const SizedBox(height: 20),
          _customField(
            controller: _titleController,
            hint: 'عنوان المناسبة',
            icon: Icons.celebration,
          ),
          const SizedBox(height: 15),
          _customField(
            controller: _eventTypeController,
            hint: 'نوع المناسبة',
            icon: Icons.category_outlined,
          ),
          const SizedBox(height: 15),
          _customField(
            controller: _descriptionController,
            hint: 'وصف مختصر',
            icon: Icons.description_outlined,
            maxLines: 3,
          ),
          const SizedBox(height: 15),
          _dateTile(
            title: 'تاريخ ووقت البداية',
            value: _formatDateTime(_startsAt),
            icon: Icons.schedule,
            onTap: _pickStartDateTime,
          ),
          const SizedBox(height: 12),
          _dateTile(
            title: 'تاريخ ووقت النهاية',
            value: _formatDateTime(_endsAt),
            icon: Icons.event_available,
            onTap: _pickEndDateTime,
          ),
          const SizedBox(height: 15),
          _customField(
            controller: _locationNameController,
            hint: 'اسم الموقع / القاعة',
            icon: Icons.location_on_outlined,
          ),
          const SizedBox(height: 15),
          _customField(
            controller: _locationAddressController,
            hint: 'العنوان التفصيلي',
            icon: Icons.map_outlined,
            maxLines: 2,
          ),
          const SizedBox(height: 15),
          _customField(
            controller: _customMessageController,
            hint: 'رسالة مخصصة داخل الدعوة',
            icon: Icons.mail_outline,
            maxLines: 3,
          ),
        ],
      ),
    );
  }

  Widget _stepInviteType() {
    return Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _stepTitle('نوع الدعوة'),
          const SizedBox(height: 8),
          Text(
            'الباقة الحالية: ${_activePlanName ?? "-"}',
            style: const TextStyle(color: Colors.white70),
          ),
          const SizedBox(height: 18),
          Expanded(
            child: GridView.builder(
              itemCount: _allowedInviteTypes.length,
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                childAspectRatio: 0.95,
                crossAxisSpacing: 14,
                mainAxisSpacing: 14,
              ),
              itemBuilder: (context, index) {
                final type = _allowedInviteTypes[index];
                final selected = _selectedInviteType == type;

                return GestureDetector(
                  onTap: () => setState(() => _selectedInviteType = type),
                  child: Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.04),
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(
                        color: selected
                            ? const Color(0xFFD4AF37)
                            : Colors.white12,
                        width: 2,
                      ),
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          _inviteTypeIcon(type),
                          color: const Color(0xFFD4AF37),
                          size: 38,
                        ),
                        const SizedBox(height: 16),
                        Text(
                          _inviteTypeTitle(type),
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                            height: 1.5,
                          ),
                        ),
                        const SizedBox(height: 10),
                        if (selected)
                          const Icon(
                            Icons.check_circle,
                            color: Color(0xFFD4AF37),
                          ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _stepAddGuests() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _stepTitle('إضافة الضيوف'),
          const SizedBox(height: 10),
          _miniStatsRow(),
          const SizedBox(height: 20),
          _sectionLabel('من جهات اتصال الموبايل'),
          const SizedBox(height: 10),

          if (_contactsPermissionDenied)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.red.withOpacity(0.08),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: Colors.redAccent.withOpacity(0.3)),
              ),
              child: const Text(
                'تم رفض إذن جهات الاتصال. فعّل الإذن من إعدادات الهاتف.',
                style: TextStyle(color: Colors.white70),
              ),
            ),

          _customField(
            controller: _guestSearchController,
            hint: 'ابحث بالاسم أو الرقم...',
            icon: Icons.search,
          ),
          const SizedBox(height: 12),

          Container(
            height: 220,
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.03),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white12),
            ),
            child: _filteredPhoneContacts.isEmpty
                ? const Center(
                    child: Text(
                      'لا توجد جهات اتصال مطابقة',
                      style: TextStyle(color: Colors.white54),
                    ),
                  )
                : ListView.builder(
                    itemCount: _filteredPhoneContacts.length,
                    itemBuilder: (context, index) {
                      final c = _filteredPhoneContacts[index];
                      final phone = c.phones.isNotEmpty
                          ? _normalizePhone(c.phones.first.number)
                          : '';
                      final exists = _selectedGuests.any(
                        (g) => g['phone'] == phone,
                      );

                      return ListTile(
                        leading: CircleAvatar(
                          backgroundColor: const Color(0xFFD4AF37),
                          child: Text(
                            c.displayName!.isNotEmpty
                                ? c.displayName![0].toUpperCase()
                                : '?',
                            style: const TextStyle(color: Colors.black),
                          ),
                        ),
                        title: Text(
                          c.displayName ?? '',
                          style: const TextStyle(color: Colors.white),
                        ),
                        subtitle: Text(
                          phone,
                          style: const TextStyle(color: Colors.white60),
                        ),
                        trailing: IconButton(
                          onPressed: exists
                              ? null
                              : () => _addPhoneContactGuest(c),
                          icon: Icon(
                            exists ? Icons.check_circle : Icons.add_circle,
                            color: const Color(0xFFD4AF37),
                          ),
                        ),
                      );
                    },
                  ),
          ),

          const SizedBox(height: 24),
          _sectionLabel('إضافة ضيف يدويًا'),
          const SizedBox(height: 10),

          _customField(
            controller: _manualGuestNameController,
            hint: 'اسم الضيف',
            icon: Icons.person_outline,
          ),
          const SizedBox(height: 10),
          _customField(
            controller: _manualGuestPhoneController,
            hint: 'رقم الجوال',
            icon: Icons.phone_outlined,
            keyboardType: TextInputType.phone,
          ),
          const SizedBox(height: 10),
          _customField(
            controller: _manualGuestEmailController,
            hint: 'البريد الإلكتروني - اختياري',
            icon: Icons.email_outlined,
            keyboardType: TextInputType.emailAddress,
          ),
          const SizedBox(height: 10),

          SizedBox(
            width: double.infinity,
            child: OutlinedButton(
              onPressed: _addManualGuest,
              style: OutlinedButton.styleFrom(
                side: const BorderSide(color: Color(0xFFD4AF37)),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
              child: const Text(
                'إضافة الضيف',
                style: TextStyle(color: Color(0xFFD4AF37)),
              ),
            ),
          ),

          const SizedBox(height: 24),
          _sectionLabel('الضيوف المضافون'),
          const SizedBox(height: 10),

          if (_selectedGuests.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 12),
              child: Text(
                'لم يتم إضافة ضيوف بعد',
                style: TextStyle(color: Colors.white54),
              ),
            ),

          ..._selectedGuests.map(_guestCard).toList(),
        ],
      ),
    );
  }

  Widget _guestCard(Map<String, dynamic> guest) {
    final tempId = guest['temp_id'] as String;
    final companions = (guest['companions_allowed'] ?? 0) as int;

    final nameController = TextEditingController(
      text: (guest['full_name'] ?? '').toString(),
    );
    final phoneController = TextEditingController(
      text: (guest['phone'] ?? '').toString(),
    );
    final emailController = TextEditingController(
      text: (guest['email'] ?? '').toString(),
    );

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.04),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white12),
      ),
      child: Column(
        children: [
          Row(
            children: [
              const Expanded(
                child: Text(
                  'الضيف',
                  style: TextStyle(
                    color: Color(0xFFD4AF37),
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              IconButton(
                onPressed: () => _removeGuest(tempId),
                icon: const Icon(Icons.delete_outline, color: Colors.redAccent),
              ),
            ],
          ),
          _editableGuestField(
            controller: nameController,
            hint: 'الاسم',
            icon: Icons.person_outline,
            onChanged: (v) => _updateGuestField(tempId, 'full_name', v),
          ),
          const SizedBox(height: 10),
          _editableGuestField(
            controller: phoneController,
            hint: 'رقم الجوال',
            icon: Icons.phone_outlined,
            keyboardType: TextInputType.phone,
            onChanged: (v) =>
                _updateGuestField(tempId, 'phone', _normalizePhone(v)),
          ),
          const SizedBox(height: 10),
          _editableGuestField(
            controller: emailController,
            hint: 'البريد الإلكتروني',
            icon: Icons.email_outlined,
            keyboardType: TextInputType.emailAddress,
            onChanged: (v) => _updateGuestField(
              tempId,
              'email',
              v.trim().isEmpty ? null : v.trim(),
            ),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              const Expanded(
                child: Text(
                  'عدد المرافقين المسموح',
                  style: TextStyle(color: Colors.white70),
                ),
              ),
              _counterBtn(
                Icons.remove,
                () => _changeGuestCompanions(tempId, -1),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                child: Text(
                  '$companions',
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              _counterBtn(Icons.add, () => _changeGuestCompanions(tempId, 1)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _stepAddAssistant() {
    return FadeInUp(
      child: Padding(
        padding: const EdgeInsets.all(25),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _stepTitle('إضافة مساعد'),
            const SizedBox(height: 10),
            const Text(
              'أضف مساعدًا من الأشخاص المقبولين عندك بالفعل لإدارة المدعوين.',
              style: TextStyle(color: Colors.white54, fontSize: 14),
            ),
            const SizedBox(height: 25),
            _customFieldWithAction(
              hint: 'رقم جوال المساعد',
              icon: Icons.person_add_alt_1,
              controller: _assistantPhoneController,
              onAdd: _addAssistantByPhone,
            ),
            const SizedBox(height: 20),
            _sectionLabel('المساعدون المتاحون'),
            const SizedBox(height: 10),
            Expanded(
              child: _acceptedAssistants.isEmpty
                  ? const Center(
                      child: Text(
                        'لا يوجد مساعدين مقبولين على حسابك حالياً',
                        style: TextStyle(color: Colors.white38),
                      ),
                    )
                  : ListView.builder(
                      itemCount: _acceptedAssistants.length,
                      itemBuilder: (context, index) {
                        final row = _acceptedAssistants[index];
                        final profile =
                            (row['profiles'] as Map<String, dynamic>? ?? {});
                        final assistantUserId =
                            row['assistant_user_id'] as String;
                        final isSelected = _selectedAssistants.any(
                          (a) => a['assistant_user_id'] == assistantUserId,
                        );

                        return Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.03),
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: isSelected
                                  ? const Color(0xFFD4AF37)
                                  : Colors.white12,
                            ),
                          ),
                          child: ListTile(
                            leading: CircleAvatar(
                              backgroundColor: const Color(0xFFD4AF37),
                              child: Text(
                                ((profile['full_name'] ?? 'A').toString())
                                    .trim()
                                    .substring(0, 1)
                                    .toUpperCase(),
                                style: const TextStyle(color: Colors.black),
                              ),
                            ),
                            title: Text(
                              (profile['full_name'] ?? 'مساعد').toString(),
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            subtitle: Text(
                              '${profile['phone'] ?? '-'}   |   ${profile['email'] ?? '-'}',
                              style: const TextStyle(
                                color: Colors.white54,
                                fontSize: 12,
                              ),
                            ),
                            trailing: Checkbox(
                              value: isSelected,
                              activeColor: const Color(0xFFD4AF37),
                              checkColor: Colors.black,
                              onChanged: (v) {
                                setState(() {
                                  if (v == true) {
                                    if (!_selectedAssistants.any(
                                      (a) =>
                                          a['assistant_user_id'] ==
                                          assistantUserId,
                                    )) {
                                      _selectedAssistants.add(row);
                                    }
                                  } else {
                                    _selectedAssistants.removeWhere(
                                      (a) =>
                                          a['assistant_user_id'] ==
                                          assistantUserId,
                                    );
                                  }
                                });
                              },
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _stepFinalPreview() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(25),
      child: Column(
        children: [
          _stepTitle('المراجعة النهائية'),
          const SizedBox(height: 14),
          const Text(
            'هذه هي هيئة كارت الدعوة التي سيتم إرسالها للضيوف',
            textAlign: TextAlign.center,
            style: TextStyle(color: Colors.white60),
          ),
          const SizedBox(height: 22),
          _buildActualInvitationPreview(),
          if (_submitStatus.isNotEmpty) ...[
            const SizedBox(height: 18),
            Text(
              _submitStatus,
              textAlign: TextAlign.center,
              style: const TextStyle(color: Color(0xFFD4AF37)),
            ),
          ],
          const SizedBox(height: 25),
          _summaryCard(),
        ],
      ),
    );
  }

  Widget _buildActualInvitationPreview() {
    final template = _selectedTemplate;
    final imageUrl = _templateImageUrl(template);
    final items = _templateLayoutItems(template);
    const previewWidth = 260.0;
    const previewHeight = 405.0;
    const scaleX = previewWidth / 360;
    const scaleY = previewHeight / 560;

    return Container(
      width: previewWidth,
      height: previewHeight,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: const Color(0xFF1E1E1E),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFD4AF37), width: 1.4),
        boxShadow: const [BoxShadow(color: Colors.black54, blurRadius: 24)],
      ),
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (imageUrl != null && imageUrl.isNotEmpty)
            Image.network(
              imageUrl,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => _defaultPreviewBackground(),
            )
          else
            _defaultPreviewBackground(),
          Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  Colors.black.withOpacity(0.40),
                  Colors.transparent,
                  Colors.black.withOpacity(0.50),
                ],
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
              ),
            ),
          ),
          if (items.isEmpty)
            _defaultPreviewContent()
          else
            ...items.map((item) {
              final id = (item['id'] ?? '').toString();
              final visible = item['visible'] != false;
              if (!visible) return const SizedBox.shrink();

              final isQr = item['is_qr'] == true || id == 'qr';
              final x = ((item['x'] ?? 42) as num).toDouble() * scaleX;
              final y = ((item['y'] ?? 80) as num).toDouble() * scaleY;

              if (isQr) {
                final size =
                    ((item['qr_size'] ?? 78) as num).toDouble() * scaleX;
                return Positioned(
                  left: x,
                  top: y,
                  child: Container(
                    padding: const EdgeInsets.all(4),
                    color: Colors.white,
                    child: Icon(
                      Icons.qr_code_2,
                      color: Colors.black,
                      size: size,
                    ),
                  ),
                );
              }

              final font = (item['font'] ?? 'Cairo').toString();
              final fontSize =
                  ((item['font_size'] ?? 20) as num).toDouble() * scaleX;
              final colorValue = item['color'] is int
                  ? item['color'] as int
                  : Colors.white.value;

              return Positioned(
                left: x,
                top: y,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 220),
                  child: Text(
                    _previewTextForItem(id, (item['text'] ?? '').toString()),
                    textAlign: TextAlign.center,
                    style: GoogleFonts.getFont(
                      font,
                      color: Color(colorValue),
                      fontSize: fontSize.clamp(9, 30),
                      fontWeight: FontWeight.bold,
                      height: 1.15,
                      shadows: const [
                        Shadow(color: Colors.black54, blurRadius: 8),
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _defaultPreviewBackground() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF1A1A1A), Color(0xFF7A5A12), Color(0xFF111111)],
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
        ),
      ),
    );
  }

  Widget _defaultPreviewContent() {
    return Padding(
      padding: const EdgeInsets.all(22),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            _titleController.text.trim().isEmpty
                ? 'عنوان المناسبة'
                : _titleController.text.trim(),
            textAlign: TextAlign.center,
            style: GoogleFonts.cairo(
              color: Colors.white,
              fontWeight: FontWeight.bold,
              fontSize: 24,
            ),
          ),
          const SizedBox(height: 18),
          Text(
            _formatDateTime(_startsAt),
            textAlign: TextAlign.center,
            style: GoogleFonts.cairo(
              color: const Color(0xFFD4AF37),
              fontSize: 15,
            ),
          ),
          const SizedBox(height: 12),
          Text(
            _locationNameController.text.trim().isEmpty
                ? 'الموقع'
                : _locationNameController.text.trim(),
            textAlign: TextAlign.center,
            style: GoogleFonts.cairo(color: Colors.white70, fontSize: 14),
          ),
          const Spacer(),
          Container(
            padding: const EdgeInsets.all(7),
            color: Colors.white,
            child: const Icon(Icons.qr_code_2, color: Colors.black, size: 54),
          ),
        ],
      ),
    );
  }

  Widget _summaryCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.04),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _summaryRow('القالب المختار', _selectedTemplateName()),
          _summaryRow('عنوان المناسبة', _titleController.text.trim()),
          _summaryRow('نوع المناسبة', _eventTypeController.text.trim()),
          _summaryRow('نوع الدعوة', _inviteTypeTitle(_selectedInviteType!)),
          _summaryRow('الباقة', _activePlanName ?? '-'),
          _summaryRow('البداية', _formatDateTime(_startsAt)),
          _summaryRow('النهاية', _formatDateTime(_endsAt)),
          _summaryRow('الموقع', _locationNameController.text.trim()),
          _summaryRow('العنوان', _locationAddressController.text.trim()),
          _summaryRow('عدد المدعوين', '$totalInvited'),
          _summaryRow('عدد المرافقين', '$totalSubGuests'),
          _summaryRow('الإجمالي', '$grandTotal'),
          _summaryRow('عدد المساعدين', '${_selectedAssistants.length}'),
        ],
      ),
    );
  }

  String _selectedTemplateName() {
    final template = _selectedTemplate;
    if (template == null) return '-';
    return (template['title'] ?? '-').toString();
  }

  String? _templateImageUrl(Map<String, dynamic>? template) {
    if (template == null) return null;
    final background = (template['background_image_url'] ?? '').toString();
    if (background.isNotEmpty) return background;
    final preview = (template['preview_image_url'] ?? '').toString();
    if (preview.isNotEmpty) return preview;
    return null;
  }

  List<Map<String, dynamic>> _templateLayoutItems(
    Map<String, dynamic>? template,
  ) {
    if (template == null) return [];
    final layout = template['layout_json'];
    if (layout is! Map) return [];
    final items = layout['items'];
    if (items is! List) return [];
    return items
        .whereType<Map>()
        .map((item) => Map<String, dynamic>.from(item))
        .toList();
  }

  String _previewTextForItem(String id, String fallback) {
    switch (id) {
      case 'event':
        return _titleController.text.trim().isEmpty
            ? 'عنوان المناسبة'
            : _titleController.text.trim();
      case 'date':
        return _formatDateTime(_startsAt);
      case 'guest':
        return _selectedGuests.isEmpty
            ? '[اسم الضيف]'
            : (_selectedGuests.first['full_name'] ?? '[اسم الضيف]').toString();
      case 'extra':
        final custom = _customMessageController.text.trim();
        if (custom.isNotEmpty) return custom;
        return fallback.trim().isEmpty ? 'يشرفنا حضوركم' : fallback;
      default:
        return fallback;
    }
  }

  Widget _summaryRow(String label, String value) {
    final safeValue = value.trim().isEmpty ? '-' : value.trim();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        children: [
          Expanded(
            flex: 4,
            child: Text(
              label,
              style: const TextStyle(color: Colors.white60, fontSize: 13),
            ),
          ),
          Expanded(
            flex: 6,
            child: Text(
              safeValue,
              textAlign: TextAlign.end,
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _miniStatsRow() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          _miniStat('المدعوين', '$totalInvited'),
          const SizedBox(width: 10),
          _miniStat('المرافقين', '$totalSubGuests'),
          const SizedBox(width: 10),
          _miniStat('الإجمالي', '$grandTotal', isHighlight: true),
        ],
      ),
    );
  }

  Widget _miniStat(String label, String value, {bool isHighlight = false}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 10),
      decoration: BoxDecoration(
        color: isHighlight
            ? const Color(0xFFD4AF37)
            : const Color(0xFFD4AF37).withOpacity(0.1),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        children: [
          Text(
            label,
            style: TextStyle(
              color: isHighlight ? Colors.black : Colors.grey[400],
              fontSize: 11,
            ),
          ),
          Text(
            value,
            style: TextStyle(
              color: isHighlight ? Colors.black : const Color(0xFFD4AF37),
              fontWeight: FontWeight.bold,
              fontSize: 16,
            ),
          ),
        ],
      ),
    );
  }

  Widget _stepTitle(String title) {
    return FadeInLeft(
      child: Text(
        title,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 26,
          fontWeight: FontWeight.bold,
          fontFamily: 'Tajawal',
        ),
      ),
    );
  }

  Widget _sectionLabel(String text) {
    return Text(
      text,
      style: const TextStyle(
        color: Color(0xFFD4AF37),
        fontSize: 14,
        fontWeight: FontWeight.w700,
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

  Widget _customField({
    required TextEditingController controller,
    required String hint,
    required IconData icon,
    int maxLines = 1,
    TextInputType keyboardType = TextInputType.text,
  }) {
    return TextField(
      controller: controller,
      maxLines: maxLines,
      keyboardType: keyboardType,
      style: const TextStyle(color: Colors.white),
      decoration: InputDecoration(
        prefixIcon: Icon(icon, color: const Color(0xFFD4AF37), size: 20),
        hintText: hint,
        hintStyle: const TextStyle(color: Colors.white24, fontSize: 14),
        filled: true,
        fillColor: Colors.white.withOpacity(0.05),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(15),
          borderSide: BorderSide.none,
        ),
        contentPadding: const EdgeInsets.symmetric(
          vertical: 18,
          horizontal: 14,
        ),
      ),
    );
  }

  Widget _editableGuestField({
    required TextEditingController controller,
    required String hint,
    required IconData icon,
    required ValueChanged<String> onChanged,
    TextInputType keyboardType = TextInputType.text,
  }) {
    return TextField(
      controller: controller,
      onChanged: onChanged,
      keyboardType: keyboardType,
      style: const TextStyle(color: Colors.white),
      decoration: InputDecoration(
        prefixIcon: Icon(icon, color: const Color(0xFFD4AF37), size: 20),
        hintText: hint,
        hintStyle: const TextStyle(color: Colors.white24, fontSize: 14),
        filled: true,
        fillColor: Colors.white.withOpacity(0.05),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(15),
          borderSide: BorderSide.none,
        ),
      ),
    );
  }

  Widget _customFieldWithAction({
    required String hint,
    required IconData icon,
    required TextEditingController controller,
    required VoidCallback onAdd,
  }) {
    return TextField(
      controller: controller,
      keyboardType: TextInputType.phone,
      style: const TextStyle(color: Colors.white),
      decoration: InputDecoration(
        prefixIcon: Icon(icon, color: const Color(0xFFD4AF37)),
        suffixIcon: IconButton(
          icon: const Icon(
            Icons.add_circle,
            color: Color(0xFFD4AF37),
            size: 30,
          ),
          onPressed: onAdd,
        ),
        hintText: hint,
        hintStyle: const TextStyle(color: Colors.white24, fontSize: 14),
        filled: true,
        fillColor: Colors.white.withOpacity(0.05),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(15),
          borderSide: BorderSide.none,
        ),
      ),
    );
  }

  Widget _dateTile({
    required String title,
    required String value,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(15),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 16),
        decoration: BoxDecoration(
          color: Colors.white.withOpacity(0.05),
          borderRadius: BorderRadius.circular(15),
        ),
        child: Row(
          children: [
            Icon(icon, color: const Color(0xFFD4AF37)),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(color: Colors.white60, fontSize: 12),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    value,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: Colors.white54),
          ],
        ),
      ),
    );
  }

  Widget _buildBottomNavbar() {
    final isLast = _currentStep == 5;

    return Container(
      padding: const EdgeInsets.all(25),
      decoration: const BoxDecoration(
        color: Color(0xFF1A1A1A),
        borderRadius: BorderRadius.vertical(top: Radius.circular(25)),
      ),
      child: ElevatedButton(
        style: ElevatedButton.styleFrom(
          backgroundColor: const Color(0xFFD4AF37),
          minimumSize: const Size(double.infinity, 55),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(15),
          ),
        ),
        onPressed: _isLoading ? null : _nextStep,
        child: _isLoading
            ? Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.black,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Flexible(
                    child: Text(
                      _submitStatus.isEmpty ? 'جاري التنفيذ...' : _submitStatus,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Colors.black,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              )
            : Text(
                isLast ? 'إنشاء وإرسال الدعوات' : 'التالي',
                style: const TextStyle(
                  color: Colors.black,
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                ),
              ),
      ),
    );
  }
}

Future<bool?> _showExitConfirmation(BuildContext context) {
  return showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      backgroundColor: const Color(0xFF1E1E1E),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: const BorderSide(color: Color(0xFFD4AF37), width: 0.5),
      ),
      title: const Text(
        'إلغاء الإنشاء؟',
        style: TextStyle(color: Colors.white, fontFamily: 'Tajawal'),
        textAlign: TextAlign.right,
      ),
      content: const Text(
        'هل أنت متأكد من رغبتك في الخروج؟ سيتم فقدان البيانات المدخلة.',
        style: TextStyle(color: Colors.white70, fontSize: 14),
        textAlign: TextAlign.right,
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(false),
          child: const Text('استمرار', style: TextStyle(color: Colors.grey)),
        ),
        ElevatedButton(
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.redAccent.withOpacity(0.85),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(10),
            ),
          ),
          onPressed: () => Navigator.of(context).pop(true),
          child: const Text('خروج', style: TextStyle(color: Colors.white)),
        ),
      ],
    ),
  );
}

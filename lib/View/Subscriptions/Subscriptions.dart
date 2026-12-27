import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../Controllers/subscription_controller.dart';
import '../../Models/subscription_plan_model.dart';

const _ink = Color(0xFF08100D);
const _emerald = Color(0xFF123D34);
const _gold = Color(0xFFD4AF37);
const _paper = Color(0xFFF7F0E3);
const _muted = Color(0xFF756B5E);

class ArhaboSubscriptionsPage extends StatefulWidget {
  const ArhaboSubscriptionsPage({super.key});

  @override
  State<ArhaboSubscriptionsPage> createState() =>
      _ArhaboSubscriptionsPageState();
}

class _ArhaboSubscriptionsPageState extends State<ArhaboSubscriptionsPage> {
  final SubscriptionController controller = Get.put(SubscriptionController());

  static final List<_PackagePlan> _plans = [
    _PackagePlan(
      code: 'welcome',
      title: 'باقة الترحيب',
      subtitle: 'تنظيم دعواتك بسهولة واحترافية',
      description:
          'خيار مثالي للمناسبات الصغيرة والعائلية، يوفّر طريقة سهلة لإرسال الدعوات ومتابعة حضور الضيوف دون تعقيد.',
      pricePerGuest: 7,
      booking: 'من 25 إلى 350 شخص',
      guestOptions: const [
        25,
        50,
        75,
        100,
        125,
        150,
        175,
        200,
        225,
        250,
        275,
        300,
        325,
        350,
      ],
      color: const Color(0xFF0F9F7B),
      icon: Icons.waving_hand_rounded,
      features: const [
        'إرسال الدعوات مباشرة من التطبيق',
        'إمكانية إرسال دعوة تجريبية قبل الإرسال النهائي',
        'إضافة داعٍ إضافي للمساعدة في توزيع الدعوات',
        'وصول الدعوات عبر واتساب',
        'إرسال تذكير تلقائي قبل موعد المناسبة يحدد مسبقا',
        'إمكانية قبول أو اعتذار المدعوين عن الحضور',
        'رمز دخول QR خاص لكل مدعو',
        'تقارير فورية لمعرفة حالة القبول والاعتذار',
        'إمكانية مسح رموز الدخول عبر التطبيق بدون أجهزة إضافية',
      ],
      suitableFor:
          'المناسبات العائلية • حفلات التخرج • الاجتماعات الصغيرة • المناسبات الخاصة',
      notes: const [
        'لا تشمل تصميم بطاقة الدعوة، ويتم تزويدنا بالتصميم من قبل العميل.',
        'يمكن توفير مشرفين لتنظيم الدخول ومسح الأكواد برسوم إضافية في مدن محددة.',
      ],
    ),
    _PackagePlan(
      code: 'hospitality',
      title: 'باقة الضيافة',
      subtitle: 'دعوة أنيقة وتجربة أفضل للضيوف',
      description:
          'مثالية للمناسبات التي تحتاج لمظهر أنيق وتنظيم احترافي مع متابعة سهلة للحضور.',
      pricePerGuest: 8,
      booking: 'من 50 إلى 450 شخص',
      guestOptions: const [50, 100, 150, 200, 250, 300, 350, 400, 450],
      color: const Color(0xFF1D67C1),
      icon: Icons.local_florist_rounded,
      badge: 'الأكثر طلبا',
      features: const [
        'تصميم دعوة رقمية جاهزة وجذابة',
        'إمكانية الاختيار من مجموعة واسعة من التصاميم',
        'إرسال الدعوات عبر التطبيق أو واتساب أو الرسائل النصية',
        'استقبال ردود المدعوين في حال الاعتذار ورسائلهم مباشرة عبر التطبيق',
        'إمكانية قبول أو اعتذار المدعوين عن الحضور',
        'إرسال تذكير تلقائي قبل موعد المناسبة يحدد مسبقا',
        'رمز دخول QR لكل مدعو',
        'تقارير فورية لمتابعة حالة الدعوات والحضور',
        'تصميم كرت مجاني من الخيارات المتاحة',
      ],
      bonus:
          'رصيد إضافي يعادل 25٪ من إجمالي الدعوات لتعويض الاعتذارات أو التعديلات.',
      suitableFor:
          'حفلات الزواج • حفلات الملكة • المناسبات العائلية الكبيرة • الفعاليات الخاصة',
    ),
    _PackagePlan(
      code: 'tashreef',
      title: 'باقة تشريف',
      subtitle: 'تجربة ضيافة راقية تريحك من عناء المتابعة والتنظيم',
      description:
          'باقة متكاملة مخصصة للمناسبات الكبيرة والراقية، حيث يتولى فريقنا إدارة الدعوات والتواصل مع الضيوف لضمان حضور منظم وتجربة تليق بمناسبتك.',
      pricePerGuest: 8,
      booking: 'من 50 إلى 250 شخص',
      guestOptions: const [50, 100, 150, 200, 250],
      color: const Color(0xFF7B4DE3),
      icon: Icons.diamond_rounded,
      featuresTitle: 'إدارة الدعوات باحتراف',
      features: const [
        'إرسال الدعوات بواسطة فريقنا المختص',
        'مراجعة وتدقيق قائمة المدعوين قبل الإرسال',
        'التنسيق مع الداعين الإضافيين عند الحاجة',
      ],
      extraSections: const [
        _PackageSection('متابعة وتواصل مع الضيوف', [
          'التواصل مع المدعوين عند الحاجة أو رغبة العميل',
          'تأكيد الحضور والمتابعة عند الحاجة',
          'قناة تواصل مباشرة عبر واتساب مع فريق الدعم 24/7',
        ]),
        _PackageSection('تصميم دعوة مميزة بالشكل المطلوب من قبل العميل', [
          'تصميم دعوة مخصص يعكس هوية المناسبة',
          'تنفيذ التصميم بصورة احترافية عالية',
        ]),
        _PackageSection('تنظيم وتقارير دقيقة', [
          'رمز دخول QR خاص لكل مدعو',
          'تقارير مباشرة ودقيقة لمتابعة الحضور',
          'إمكانية توفير الدعوة باللغتين العربية والإنجليزية',
        ]),
      ],
      bonus:
          'رصيد إضافي يعادل 35٪ من إجمالي الدعوات لتعويض الاعتذارات أو التعديلات.',
      suitableFor:
          'حفلات الزواج الكبيرة • مناسبات كبار الشخصيات • المناسبات الرسمية • حفلات الاستقبال الفاخرة',
    ),
    _PackagePlan(
      code: 'business',
      title: 'باقة الأعمال والمؤتمرات',
      subtitle: 'حل متكامل لإدارة الفعاليات الرسمية باحترافية عالية',
      description:
          'باقة مصممة لتنظيم الفعاليات المؤسسية والرسمية، مع أدوات متقدمة لإدارة الدعوات والحضور والتقارير الفورية.',
      priceLabel: 'حسب متطلبات الفعالية',
      booking: 'تحدد الأعداد والخدمات بعد دراسة احتياج الجهة المنظمة',
      color: const Color(0xFFDB7E55),
      icon: Icons.business_center_rounded,
      suitableFor:
          'المؤتمرات • الاجتماعات التنفيذية • المعارض • إطلاق المنتجات • الفعاليات الحكومية • المناسبات المؤسسية',
      featuresTitle: 'إدارة الدعوات والحضور',
      features: const [
        'تصميم دعوة رسمية تحمل هوية الجهة أو شعارها',
        'إرسال الدعوات عبر البريد الإلكتروني أو واتساب أو الرسائل النصية',
        'إصدار رمز دخول QR خاص لكل مدعو',
        'تسجيل الحضور عند الوصول عبر مسح الأكواد',
        'تقارير فورية لمتابعة الحضور الفعلي',
      ],
      extraSections: const [
        _PackageSection('لوحة تحكم مخصصة للجهة المنظمة', [
          'لوحة تحكم لإدارة الدعوات بسهولة',
          'رفع قوائم الضيوف وتحديث بياناتهم في أي وقت',
          'متابعة حالة الدعوات والحضور بشكل مباشر',
          'عرض الإحصائيات والتقارير لحظة بلحظة',
        ]),
        _PackageSection('إدارة الضيوف والتنسيق', [
          'مراجعة قائمة المدعوين قبل الإرسال',
          'متابعة الردود والاستفسارات',
          'تقديم الدعم للمدعوين عند الحاجة',
        ]),
        _PackageSection('مزايا احترافية إضافية', [
          'تخصيص الدعوة وفق هوية الجهة المنظمة',
          'إمكانية توفير الدعوة باللغتين العربية والإنجليزية',
          'تقارير تفصيلية قابلة للتصدير',
          'دعم فني مخصص خلال فترة الإعداد',
        ]),
        _PackageSection('خدمات اختيارية', [
          'توفير موظفين لتنظيم الدخول ومسح رموز الحضور',
        ]),
      ],
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: _paper,
        appBar: AppBar(
          backgroundColor: Colors.transparent,
          elevation: 0,
          iconTheme: const IconThemeData(color: _ink),
          title: const Text(
            'الباقات',
            style: TextStyle(color: _ink, fontWeight: FontWeight.w900),
          ),
          centerTitle: true,
        ),
        body: SafeArea(
          top: false,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
            children: [
              Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 900),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _buildHeader(),
                      const SizedBox(height: 14),
                      ..._plans.map((plan) {
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 14),
                          child: _PackageCard(
                            key: ValueKey(plan.code),
                            plan: plan,
                            onSubscribe: () => _subscribe(plan),
                          ),
                        );
                      }),
                      const SizedBox(height: 8),
                      _buildChooser(),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [_emerald, _ink],
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: _emerald.withOpacity(.18),
            blurRadius: 24,
            offset: const Offset(0, 14),
          ),
        ],
      ),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'اختر الباقة المناسبة لمناسبتك',
            style: TextStyle(
              color: Colors.white,
              fontSize: 24,
              fontWeight: FontWeight.w900,
            ),
          ),
          SizedBox(height: 8),
          Text(
            'اضغط على أي باقة لعرض التفاصيل، واختر عدد الأشخاص ليظهر إجمالي السعر مباشرة.',
            style: TextStyle(color: Colors.white70, height: 1.55),
          ),
        ],
      ),
    );
  }

  Widget _buildChooser() {
    final rows = const [
      'مناسبة صغيرة → باقة الترحيب',
      'مناسبة عائلية كبيرة → باقة الضيافة',
      'مناسبة فاخرة أو VIP → باقة تشريف',
      'فعالية رسمية أو مؤتمر → باقة الأعمال والمؤتمرات',
    ];

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: _cardDecoration(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'كيف تختار الباقة المناسبة؟',
            style: TextStyle(
              color: _ink,
              fontSize: 18,
              fontWeight: FontWeight.w900,
            ),
          ),
          const SizedBox(height: 10),
          ...rows.map(
            (row) => Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.check_circle, color: _gold, size: 18),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      row,
                      style: const TextStyle(
                        color: _muted,
                        fontWeight: FontWeight.w700,
                        height: 1.35,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  SubscriptionPlanModel? _findDbPlan(_PackagePlan plan) {
    for (final dbPlan in controller.plans) {
      final code = dbPlan.code.toLowerCase();
      final name = dbPlan.name;
      if (code == plan.code ||
          code.contains(plan.code) ||
          name.contains(plan.title.replaceFirst('باقة ', ''))) {
        return dbPlan;
      }
    }
    return null;
  }

  void _subscribe(_PackagePlan plan) {
    final dbPlan = _findDbPlan(plan);
    if (dbPlan == null) {
      Get.snackbar(
        'الباقة غير مربوطة',
        'أضف باقة ${plan.title} في قاعدة البيانات بنفس الكود: ${plan.code}',
      );
      return;
    }
    controller.subscribe(dbPlan);
  }
}

class _PackageCard extends StatefulWidget {
  const _PackageCard({
    super.key,
    required this.plan,
    required this.onSubscribe,
  });

  final _PackagePlan plan;
  final VoidCallback onSubscribe;

  @override
  State<_PackageCard> createState() => _PackageCardState();
}

class _PackageCardState extends State<_PackageCard> {
  late int? _selectedGuests;

  _PackagePlan get plan => widget.plan;

  @override
  void initState() {
    super.initState();
    _selectedGuests = plan.guestOptions.isEmpty
        ? null
        : plan.guestOptions.first;
  }

  int? get _totalPrice {
    if (plan.pricePerGuest == null || _selectedGuests == null) return null;
    return plan.pricePerGuest! * _selectedGuests!;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: _cardDecoration(borderColor: plan.color.withOpacity(.24)),
      child: Theme(
        data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
        child: ExpansionTile(
          tilePadding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          iconColor: plan.color,
          collapsedIconColor: _muted,
          title: _buildSummary(),
          children: [
            const SizedBox(height: 4),
            _buildPricingSelector(),
            _section(plan.featuresTitle, plan.features, plan.color),
            ...plan.extraSections.map(
              (section) => _section(section.title, section.items, plan.color),
            ),
            if (plan.bonus != null)
              _noteBox('رصيد دعوات تعويضي', plan.bonus!, Icons.card_giftcard),
            _noteBox('مناسبة لـ', plan.suitableFor, Icons.event_available),
            if (plan.notes.isNotEmpty)
              _section('ملاحظات', plan.notes, const Color(0xFFDB7E55)),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton.icon(
                onPressed: widget.onSubscribe,
                icon: const Icon(Icons.touch_app),
                label: const Text('اختيار الباقة'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: plan.color,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSummary() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 46,
              height: 46,
              decoration: BoxDecoration(
                color: plan.color.withOpacity(.12),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Icon(plan.icon, color: plan.color, size: 24),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          plan.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: _ink,
                            fontSize: 19,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                      if (plan.badge != null)
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 9,
                            vertical: 5,
                          ),
                          decoration: BoxDecoration(
                            color: _gold.withOpacity(.16),
                            borderRadius: BorderRadius.circular(100),
                          ),
                          child: Text(
                            plan.badge!,
                            style: const TextStyle(
                              color: _gold,
                              fontSize: 11,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 5),
                  Text(
                    plan.subtitle,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: _muted,
                      fontWeight: FontWeight.w700,
                      height: 1.35,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Text(
          plan.description,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(color: _muted, height: 1.45),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            _chip(Icons.payments_rounded, plan.priceText, plan.color),
            _chip(Icons.groups_rounded, plan.guestRangeText, _emerald),
          ],
        ),
      ],
    );
  }

  Widget _buildPricingSelector() {
    if (plan.guestOptions.isEmpty || plan.pricePerGuest == null) {
      return _infoBox(
        icon: Icons.request_quote_rounded,
        title: 'تسعير مخصص',
        text: 'يتم تحديد السعر والإجمالي حسب متطلبات الفعالية.',
      );
    }

    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(top: 10, bottom: 4),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: plan.color.withOpacity(.08),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: plan.color.withOpacity(.14)),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final compact = constraints.maxWidth < 430;
          if (compact) {
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _guestDropdown(),
                const SizedBox(height: 10),
                _totalBox(),
              ],
            );
          }

          return Row(
            children: [
              Expanded(child: _guestDropdown()),
              const SizedBox(width: 12),
              Expanded(child: _totalBox()),
            ],
          );
        },
      ),
    );
  }

  Widget _guestDropdown() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'عدد الأشخاص',
          style: TextStyle(
            color: _ink,
            fontSize: 13,
            fontWeight: FontWeight.w900,
          ),
        ),
        const SizedBox(height: 8),
        Text(
          plan.guestRangeText,
          style: const TextStyle(
            color: _muted,
            fontSize: 12,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<int>(
          value: _selectedGuests,
          isExpanded: true,
          decoration: InputDecoration(
            filled: true,
            fillColor: Colors.white,
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 12,
              vertical: 12,
            ),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide(color: plan.color.withOpacity(.22)),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide(color: plan.color.withOpacity(.22)),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide(color: plan.color, width: 1.4),
            ),
          ),
          icon: Icon(Icons.keyboard_arrow_down_rounded, color: plan.color),
          items: plan.guestOptions
              .map(
                (count) => DropdownMenuItem<int>(
                  value: count,
                  child: Text('$count شخص'),
                ),
              )
              .toList(),
          onChanged: (value) => setState(() => _selectedGuests = value),
        ),
      ],
    );
  }

  Widget _totalBox() {
    return Container(
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: plan.color.withOpacity(.18)),
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: plan.color.withOpacity(.12),
              borderRadius: BorderRadius.circular(13),
            ),
            child: Icon(Icons.payments_rounded, color: plan.color, size: 20),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${plan.pricePerGuest} ريال × $_selectedGuests',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: _muted,
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  '${_totalPrice ?? 0} ريال إجمالي الباقة',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: plan.color,
                    fontSize: 16,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _section(String title, List<String> items, Color color) {
    return Padding(
      padding: const EdgeInsets.only(top: 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              color: _ink,
              fontSize: 16,
              fontWeight: FontWeight.w900,
            ),
          ),
          const SizedBox(height: 9),
          ...items.map(
            (item) => Padding(
              padding: const EdgeInsets.only(bottom: 9),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.check_circle_outline, color: color, size: 19),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      item,
                      style: const TextStyle(
                        color: _muted,
                        fontWeight: FontWeight.w600,
                        height: 1.4,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _noteBox(String title, String text, IconData icon) {
    return _infoBox(icon: icon, title: title, text: text);
  }

  Widget _infoBox({
    required IconData icon,
    required String title,
    required String text,
  }) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(top: 12),
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: plan.color.withOpacity(.08),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: plan.color.withOpacity(.14)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: plan.color, size: 20),
          const SizedBox(width: 9),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: _ink,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  text,
                  style: const TextStyle(
                    color: _muted,
                    height: 1.4,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _chip(IconData icon, String text, Color color) {
    return Container(
      constraints: const BoxConstraints(maxWidth: 310),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: color.withOpacity(.10),
        borderRadius: BorderRadius.circular(100),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 16),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              text,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: color,
                fontSize: 12,
                fontWeight: FontWeight.w900,
                height: 1.25,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

BoxDecoration _cardDecoration({Color? borderColor}) {
  return BoxDecoration(
    color: Colors.white,
    borderRadius: BorderRadius.circular(24),
    border: Border.all(color: borderColor ?? Colors.black.withOpacity(.06)),
    boxShadow: [
      BoxShadow(
        color: _ink.withOpacity(.07),
        blurRadius: 22,
        offset: const Offset(0, 12),
      ),
    ],
  );
}

class _PackagePlan {
  final String code;
  final String title;
  final String subtitle;
  final String description;
  final int? pricePerGuest;
  final String? priceLabel;
  final String booking;
  final List<int> guestOptions;
  final Color color;
  final IconData icon;
  final String? badge;
  final String featuresTitle;
  final List<String> features;
  final List<_PackageSection> extraSections;
  final String? bonus;
  final String suitableFor;
  final List<String> notes;

  const _PackagePlan({
    required this.code,
    required this.title,
    required this.subtitle,
    required this.description,
    this.pricePerGuest,
    this.priceLabel,
    required this.booking,
    this.guestOptions = const [],
    required this.color,
    required this.icon,
    this.badge,
    this.featuresTitle = 'المميزات',
    required this.features,
    this.extraSections = const [],
    this.bonus,
    required this.suitableFor,
    this.notes = const [],
  });

  String get priceText {
    if (pricePerGuest != null) return '$pricePerGuest ريال للشخص';
    return priceLabel ?? 'حسب الطلب';
  }

  String get guestRangeText {
    if (guestOptions.isNotEmpty) {
      return 'من ${guestOptions.first} إلى ${guestOptions.last} شخص';
    }
    return booking;
  }
}

class _PackageSection {
  final String title;
  final List<String> items;

  const _PackageSection(this.title, this.items);
}

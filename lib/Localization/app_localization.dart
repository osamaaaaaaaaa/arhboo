import 'package:get/get.dart';

class AppLocalization extends Translations {
  @override
  // TODO: implement keys
  Map<String, Map<String, String>> get keys => {
    'en': {},
    'ar': {
      "home_welcome": "مرحبًا بعودتك",
      "home_title": "لننظم مناسباتك",

      "home_stats_events": "المناسبات",
      "home_stats_guests": "المدعوين",

      "home_action_guests": "المدعوين",
      "home_action_invite": "دعوة",
      "home_action_scan": "مسح",

      "home_create_event": "إنشاء مناسبة",

      "home_event_guests_count": "عدد المدعوين",
      "home_event_details": "تفاصيل المناسبة",

      "event_create_title": "إنشاء مناسبة",
      "event_name": "اسم المناسبة",
      "event_date": "تاريخ المناسبة",
      "event_location": "موقع المناسبة",

      "event_created_success": "تم إنشاء المناسبة بنجاح",
      "event_deleted_success": "تم حذف المناسبة بنجاح",

      "event_empty_title": "لا توجد مناسبات بعد",
      "event_empty_subtitle": "أنشئ مناسبتك الأولى وابدأ بدعوة المدعوين",

      "invitation_title": "الدعوة",
      "invitation_select_template": "اختيار القالب",
      "invitation_preview": "معاينة الدعوة",

      "invitation_generate": "إنشاء الدعوة",
      "invitation_send": "إرسال الدعوة",

      "invitation_sent_success": "تم إرسال الدعوة بنجاح",

      "guest_title": "المدعوين",
      "guest_add": "إضافة مدعو",
      "guest_name": "اسم المدعو",
      "guest_phone": "رقم الهاتف",
      "guest_companions": "المرافقون",

      "guest_added_success": "تم إضافة المدعو بنجاح",
      "guest_removed_success": "تم حذف المدعو بنجاح",

      "guest_limit_reached": "تم الوصول إلى الحد الأقصى للمدعوين",

      "qr_scan_title": "مسح رمز QR",
      "qr_scan_hint": "قم بمحاذاة رمز QR داخل الإطار",

      "qr_scan_success": "تم تسجيل الحضور",
      "qr_scan_failed": "رمز QR غير صالح",

      "attendance_title": "الحضور",
      "attendance_checked_in": "تم الحضور",
      "attendance_already_scanned": "تم المسح مسبقًا",

      "auth_login_title": "تسجيل الدخول",
      "auth_phone_hint": "أدخل رقم هاتفك",
      "auth_send_otp": "إرسال الرمز",
      "auth_verify_otp": "تأكيد الرمز",

      "auth_login_success": "تم تسجيل الدخول بنجاح",
      "auth_login_failed": "فشل تسجيل الدخول",

      "auth_logout": "تسجيل الخروج",

      "common_loading": "جاري التحميل...",
      "common_error": "حدث خطأ ما",
      "common_retry": "إعادة المحاولة",
      "common_confirm": "تأكيد",
      "common_cancel": "إلغاء",
      "common_save": "حفظ",
      "common_delete": "حذف",
      "common_next": "التالي",
      "common_done": "تم",
      "home_hero_title": "اصنع دعوات جميلة بكل سهولة",
      "home_hero_subtitle": "صمم، ادعُ، وأدِر مناسباتك في مكان واحد",

      "home_templates_title": "القوالب",
      "template_preview": "معاينة",

      "home_plans_title": "الباقات",
      "plan_free": "مجانية",
      "plan_pro": "احترافية",

      "home_about_title": "لماذا نحن",
      "home_about_qr": "تتبع الحضور عبر QR بسرعة",
      "home_about_guests": "إدارة المدعوين مع المرافقين",
      "home_about_templates": "قوالب دعوات مميزة",

      // "home_create_event": "إنشاء مناسبة"
    },
  };
}

// ignore_for_file: file_names, use_key_in_widget_constructors

import 'package:arhboo/Utils/arhboo_theme.dart';
import 'package:arhboo/View/Auth/Auth.dart';
import 'package:flutter/material.dart';
import 'package:get/route_manager.dart';
import 'package:google_fonts/google_fonts.dart';

class UltraPremiumGuestPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: ArhbooTheme.obsidian,
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 28),
            child: Column(
              children: [
                const SizedBox(height: 16),
                const ArhbooCrest(size: 96),
                const SizedBox(height: 18),
                Text(
                  'أرحبوا',
                  style: GoogleFonts.amiri(
                    fontSize: 42,
                    fontWeight: FontWeight.bold,
                    color: ArhbooTheme.ivory,
                    height: 1.1,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'منصة الدعوات الذكية وإدارة الضيوف',
                  style: GoogleFonts.tajawal(
                    fontSize: 13,
                    color: ArhbooTheme.gold,
                    letterSpacing: 0.5,
                  ),
                ),
                const SizedBox(height: 20),
                const ArhbooZariDivider(),
                const SizedBox(height: 24),
                Text(
                  'دعواتٌ ملكيةٌ تليق بمقام ضيوفك',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.amiri(
                    fontSize: 28,
                    fontWeight: FontWeight.bold,
                    color: ArhbooTheme.ivory,
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  'أنشئ مناسبتك في دقائق، أرسل رابطاً خاصاً لكل صديق عبر واتساب، وتابع تأكيدات الحضور والدخول على البوابة لحظة بلحظة.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.tajawal(
                    fontSize: 13.5,
                    color: ArhbooTheme.muted,
                    height: 1.7,
                  ),
                ),
                const SizedBox(height: 28),
                _FeatureCard(
                  icon: Icons.auto_awesome_rounded,
                  title: 'تصاميم بهوية عربية أصيلة',
                  subtitle: 'بطاقات دعوة راقية مستوحاة من البشت والزري الذهبي.',
                ),
                const SizedBox(height: 12),
                _FeatureCard(
                  icon: Icons.chat_bubble_outline_rounded,
                  title: 'روابط خاصة لكل مدعو عبر واتساب',
                  subtitle: 'كل ضيف يحصل على رابط فريد لتأكيد الحضور أو الاعتذار.',
                ),
                const SizedBox(height: 12),
                _FeatureCard(
                  icon: Icons.qr_code_scanner_rounded,
                  title: 'بوابة دخول سريعة ومنظمة',
                  subtitle: 'امسح بطاقة الدخول على باب القاعة في جزء من الثانية.',
                ),
                const SizedBox(height: 32),
                ArhbooGoldButton(
                  label: 'دخول المضيف والبدء',
                  icon: Icons.arrow_back_rounded,
                  onPressed: () => Get.to(() => AuthScreen()),
                ),
                const SizedBox(height: 16),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _FeatureCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;

  const _FeatureCard({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: ArhbooTheme.card,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: ArhbooTheme.borderSubtle),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: ArhbooTheme.cardElevated,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: ArhbooTheme.border),
            ),
            child: Icon(icon, color: ArhbooTheme.gold, size: 22),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: GoogleFonts.tajawal(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: ArhbooTheme.ivory,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  subtitle,
                  style: GoogleFonts.tajawal(
                    fontSize: 12,
                    color: ArhbooTheme.muted,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ignore_for_file: use_key_in_widget_constructors

import 'package:arhboo/Utils/arhboo_theme.dart';
import 'package:arhboo/View/Home/Home.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class AuthScreen extends StatefulWidget {
  @override
  _AuthScreenState createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final SupabaseClient supabase = Supabase.instance.client;

  bool _isLogin = true;
  bool _isLoading = false;

  final TextEditingController _loginEmailController = TextEditingController();
  final TextEditingController _loginPasswordController = TextEditingController();

  final TextEditingController _registerNameController = TextEditingController();
  final TextEditingController _registerPhoneController = TextEditingController();
  final TextEditingController _registerEmailController = TextEditingController();
  final TextEditingController _registerPasswordController = TextEditingController();

  bool _loginObscure = true;
  bool _registerObscure = true;

  @override
  void dispose() {
    _loginEmailController.dispose();
    _loginPasswordController.dispose();
    _registerNameController.dispose();
    _registerPhoneController.dispose();
    _registerEmailController.dispose();
    _registerPasswordController.dispose();
    super.dispose();
  }

  void _showSnack(String msg, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor: isError ? ArhbooTheme.danger : ArhbooTheme.cardElevated,
      ),
    );
  }

  Future<void> _handleLogin() async {
    final email = _loginEmailController.text.trim();
    final password = _loginPasswordController.text;
    if (email.isEmpty || password.isEmpty) {
      _showSnack('يرجى إدخال البريد الإلكتروني وكلمة المرور', isError: true);
      return;
    }

    setState(() => _isLoading = true);
    try {
      await supabase.auth.signInWithPassword(email: email, password: password);
      if (!mounted) return;
      Get.offAll(() => const ProfessionalHomePage());
    } on AuthException catch (e) {
      _showSnack(e.message, isError: true);
    } catch (_) {
      _showSnack('تعذر تسجيل الدخول، تحقق من بياناتك', isError: true);
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _handleRegister() async {
    final name = _registerNameController.text.trim();
    final phone = _registerPhoneController.text.trim();
    final email = _registerEmailController.text.trim();
    final password = _registerPasswordController.text;

    if (name.isEmpty || email.isEmpty || password.length < 6) {
      _showSnack(
        'يرجى إدخال الاسم والبريد الإلكتروني وكلمة مرور من 6 أحرف على الأقل',
        isError: true,
      );
      return;
    }

    setState(() => _isLoading = true);
    try {
      final res = await supabase.auth.signUp(
        email: email,
        password: password,
        data: {
          'name': name,
          'full_name': name,
          'phone': phone,
          'role': 'host',
        },
      );

      if (!mounted) return;
      if (res.session != null) {
        Get.offAll(() => const ProfessionalHomePage());
      } else {
        _showSnack('تم إنشاء الحساب بنجاح، يمكنك تسجيل الدخول الآن');
        setState(() => _isLogin = true);
      }
    } on AuthException catch (e) {
      _showSnack(e.message, isError: true);
    } catch (_) {
      _showSnack('تعذر إنشاء الحساب، حاول مرة أخرى', isError: true);
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _handleResetPassword() async {
    final email = _loginEmailController.text.trim();
    if (email.isEmpty) {
      _showSnack('أدخل بريدك الإلكتروني أولاً لاستعادة كلمة المرور', isError: true);
      return;
    }
    try {
      await supabase.auth.resetPasswordForEmail(email);
      _showSnack('تم إرسال رابط استعادة كلمة المرور إلى بريدك');
    } catch (_) {
      _showSnack('تعذر إرسال رابط الاستعادة', isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: ArhbooTheme.obsidian,
        appBar: AppBar(
          backgroundColor: Colors.transparent,
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 18),
            onPressed: () => Get.back(),
          ),
        ),
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 12),
            child: Column(
              children: [
                const ArhbooCrest(size: 72),
                const SizedBox(height: 14),
                Text(
                  _isLogin ? 'مرحباً بعودتك' : 'إنشاء حساب مضيف',
                  style: GoogleFonts.amiri(
                    fontSize: 30,
                    fontWeight: FontWeight.bold,
                    color: ArhbooTheme.ivory,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'أدر مناسباتك وضيوفك من جوالك والويب معاً',
                  style: GoogleFonts.tajawal(
                    fontSize: 13,
                    color: ArhbooTheme.muted,
                  ),
                ),
                const SizedBox(height: 24),
                Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(
                    color: ArhbooTheme.card,
                    borderRadius: BorderRadius.circular(30),
                    border: Border.all(color: ArhbooTheme.borderSubtle),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: _TabPill(
                          label: 'تسجيل الدخول',
                          active: _isLogin,
                          onTap: () => setState(() => _isLogin = true),
                        ),
                      ),
                      Expanded(
                        child: _TabPill(
                          label: 'حساب جديد',
                          active: !_isLogin,
                          onTap: () => setState(() => _isLogin = false),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 22),
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: ArhbooTheme.card,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: ArhbooTheme.border),
                  ),
                  child: _isLogin ? _buildLoginForm() : _buildRegisterForm(),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLoginForm() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          controller: _loginEmailController,
          keyboardType: TextInputType.emailAddress,
          textDirection: TextDirection.ltr,
          decoration: const InputDecoration(
            labelText: 'البريد الإلكتروني',
            prefixIcon: Icon(Icons.mail_outline_rounded, size: 19),
          ),
        ),
        const SizedBox(height: 14),
        TextField(
          controller: _loginPasswordController,
          obscureText: _loginObscure,
          textDirection: TextDirection.ltr,
          decoration: InputDecoration(
            labelText: 'كلمة المرور',
            prefixIcon: const Icon(Icons.lock_outline_rounded, size: 19),
            suffixIcon: IconButton(
              icon: Icon(
                _loginObscure
                    ? Icons.visibility_off_outlined
                    : Icons.visibility_outlined,
                size: 19,
              ),
              onPressed: () => setState(() => _loginObscure = !_loginObscure),
            ),
          ),
        ),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            onPressed: _handleResetPassword,
            child: Text(
              'نسيت كلمة المرور؟',
              style: GoogleFonts.tajawal(
                color: ArhbooTheme.gold,
                fontSize: 12,
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        ArhbooGoldButton(
          label: 'دخول',
          isLoading: _isLoading,
          onPressed: _handleLogin,
        ),
      ],
    );
  }

  Widget _buildRegisterForm() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          controller: _registerNameController,
          decoration: const InputDecoration(
            labelText: 'الاسم الكامل',
            prefixIcon: Icon(Icons.person_outline_rounded, size: 19),
          ),
        ),
        const SizedBox(height: 14),
        TextField(
          controller: _registerPhoneController,
          keyboardType: TextInputType.phone,
          textDirection: TextDirection.ltr,
          decoration: const InputDecoration(
            labelText: 'رقم الجوال',
            prefixIcon: Icon(Icons.phone_outlined, size: 19),
          ),
        ),
        const SizedBox(height: 14),
        TextField(
          controller: _registerEmailController,
          keyboardType: TextInputType.emailAddress,
          textDirection: TextDirection.ltr,
          decoration: const InputDecoration(
            labelText: 'البريد الإلكتروني',
            prefixIcon: Icon(Icons.mail_outline_rounded, size: 19),
          ),
        ),
        const SizedBox(height: 14),
        TextField(
          controller: _registerPasswordController,
          obscureText: _registerObscure,
          textDirection: TextDirection.ltr,
          decoration: InputDecoration(
            labelText: 'كلمة المرور',
            prefixIcon: const Icon(Icons.lock_outline_rounded, size: 19),
            suffixIcon: IconButton(
              icon: Icon(
                _registerObscure
                    ? Icons.visibility_off_outlined
                    : Icons.visibility_outlined,
                size: 19,
              ),
              onPressed: () =>
                  setState(() => _registerObscure = !_registerObscure),
            ),
          ),
        ),
        const SizedBox(height: 20),
        ArhbooGoldButton(
          label: 'إنشاء الحساب',
          isLoading: _isLoading,
          onPressed: _handleRegister,
        ),
      ],
    );
  }
}

class _TabPill extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _TabPill({
    required this.label,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        height: 40,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: active ? ArhbooTheme.gold : Colors.transparent,
          borderRadius: BorderRadius.circular(25),
        ),
        child: Text(
          label,
          style: GoogleFonts.tajawal(
            fontSize: 13,
            fontWeight: FontWeight.bold,
            color: active ? const Color(0xFF14110B) : ArhbooTheme.muted,
          ),
        ),
      ),
    );
  }
}

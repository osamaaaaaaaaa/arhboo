// ignore_for_file: avoid_print

import 'package:arhboo/Services/user_services.dart';
import 'package:get/get.dart';
import '../services/auth_service.dart';
import '../models/user_model.dart';

class AuthController extends GetxController {
  final AuthService _authService = AuthService();
  final UserService _userService = UserService();

  // Reactive variables
  var isLoggedIn = false.obs;
  var isLoading = false.obs;
  var currentUser = Rxn<UserModel>();

  // تسجيل الدخول بالهاتف (OTP)
  Future<void> signIn(String phone) async {
    isLoading.value = true;
    try {
      // خطوة 1: طلب OTP
      await _authService.signInWithPhone(phone);

      // خطوة 2: بعد تأكيد OTP، نحصل على User object
      final user = _authService.currentUser;
      if (user != null) {
        // خطوة 3: إنشاء Row المستخدم لو مش موجود
        await createUserIfNotExists(user.id, phone);

        // خطوة 4: تحميل بيانات المستخدم
        await loadUserProfile(user.id);

        isLoggedIn.value = true;
      } else {
        Get.snackbar('Login Failed', 'Unable to retrieve user');
      }
    } catch (e, st) {
      print('SignIn Error: $e\n$st');
      Get.snackbar('Error', e.toString());
    } finally {
      isLoading.value = false;
    }
  }

  // إنشاء المستخدم لو مش موجود
  Future<void> createUserIfNotExists(String userId, String phone) async {
    try {
      final existingUser = await _userService.getUserById(userId);
      if (existingUser == null) {
        final newUser = UserModel(id: userId, phone: phone, role: 'client');
        await _userService.updateUser(newUser); // insert
      }
    } catch (e, st) {
      print('Create User Error: $e\n$st');
      Get.snackbar('Error', 'Failed to create user');
    }
  }

  // تحميل بيانات المستخدم
  Future<void> loadUserProfile(String userId) async {
    try {
      final user = await _userService.getUserById(userId);
      if (user != null) {
        currentUser.value = user;
      }
    } catch (e, st) {
      print('Load User Error: $e\n$st');
      Get.snackbar('Error', 'Failed to load user profile');
    }
  }

  // تسجيل الخروج
  Future<void> signOut() async {
    isLoading.value = true;
    try {
      await _authService.signOut();
      isLoggedIn.value = false;
      currentUser.value = null;
    } catch (e, st) {
      print('SignOut Error: $e\n$st');
      Get.snackbar('Error', 'Failed to sign out');
    } finally {
      isLoading.value = false;
    }
  }
}

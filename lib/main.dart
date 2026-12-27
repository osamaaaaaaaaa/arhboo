// ignore_for_file: use_key_in_widget_constructors, camel_case_types

import 'package:arhboo/GuestLanding.dart';
import 'package:arhboo/Localization/app_localization.dart';
import 'package:flutter/cupertino.dart';
import 'package:get/get.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

const supabaseUrl = 'https://wukcqkjucrfngdjpvjsv.supabase.co';
const supabaseKey =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1a2Nxa2p1Y3JmbmdkanB2anN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2ODM4OTAsImV4cCI6MjExMzI1OTg5MH0.BNiJ89syPCftvab5JId67o2DBLwkHMp5BofWoKd4m5I';

void main(List<String> args) async {
  WidgetsFlutterBinding.ensureInitialized();

  await Supabase.initialize(url: supabaseUrl, anonKey: supabaseKey);

  runApp(app());
}

class app extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return GetMaterialApp(
      debugShowCheckedModeBanner: false,
      translations: AppLocalization(),
      locale: const Locale('ar'),
      home: UltraPremiumGuestPage(),
    );
  }
}

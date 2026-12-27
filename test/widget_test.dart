import 'package:flutter_test/flutter_test.dart';
import 'package:arhboo/GuestLanding.dart';
import 'package:flutter/material.dart';

void main() {
  testWidgets('Guest landing renders Arhboo brand', (WidgetTester tester) async {
    await tester.pumpWidget(MaterialApp(home: UltraPremiumGuestPage()));
    expect(find.text('أرحبوا'), findsOneWidget);
  });
}

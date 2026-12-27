import 'dart:ui';

class CustomDesignModel {
  String imagePath;
  Offset eventNamePos;
  Offset datePos;
  Offset guestNamePos;
  double fontSize;

  CustomDesignModel({
    required this.imagePath,
    this.eventNamePos = const Offset(50, 50),
    this.datePos = const Offset(50, 100),
    this.guestNamePos = const Offset(50, 150),
    this.fontSize = 20,
  });
}

import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class ArhbooTheme {
  static const Color obsidian = Color(0xFF0B0B0A);
  static const Color obsidianDeep = Color(0xFF070706);
  static const Color card = Color(0xFF141311);
  static const Color cardElevated = Color(0xFF1B1916);
  static const Color gold = Color(0xFFF2CA74);
  static const Color goldDeep = Color(0xFFC8963E);
  static const Color ivory = Color(0xFFFAF4EC);
  static const Color muted = Color(0xFFA89F91);
  static const Color border = Color(0x40D4A553);
  static const Color borderSubtle = Color(0x26D4A553);
  static const Color danger = Color(0xFFE05A5A);
  static const Color success = Color(0xFF34D399);

  static ThemeData get darkTheme {
    final base = ThemeData.dark(useMaterial3: true);
    return base.copyWith(
      scaffoldBackgroundColor: obsidian,
      canvasColor: obsidian,
      cardColor: card,
      colorScheme: const ColorScheme.dark(
        primary: gold,
        onPrimary: Color(0xFF14110B),
        secondary: goldDeep,
        onSecondary: Color(0xFF14110B),
        surface: card,
        onSurface: ivory,
        error: danger,
      ),
      textTheme: GoogleFonts.tajawalTextTheme(base.textTheme).apply(
        bodyColor: ivory,
        displayColor: ivory,
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: obsidian,
        foregroundColor: ivory,
        elevation: 0,
        centerTitle: true,
        titleTextStyle: GoogleFonts.amiri(
          color: ivory,
          fontSize: 22,
          fontWeight: FontWeight.bold,
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: obsidianDeep,
        hintStyle: const TextStyle(color: muted, fontSize: 13),
        labelStyle: const TextStyle(color: muted, fontSize: 13),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: borderSubtle),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: gold, width: 1.2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: danger),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: gold,
          foregroundColor: const Color(0xFF14110B),
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(30),
          ),
          textStyle: GoogleFonts.tajawal(
            fontWeight: FontWeight.bold,
            fontSize: 14,
          ),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: cardElevated,
        contentTextStyle: GoogleFonts.tajawal(color: ivory, fontSize: 13),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: const BorderSide(color: border),
        ),
      ),
    );
  }
}

class ArhbooCrest extends StatelessWidget {
  final double size;
  const ArhbooCrest({super.key, this.size = 76});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      padding: EdgeInsets.all(size * 0.14),
      decoration: BoxDecoration(
        color: ArhbooTheme.cardElevated,
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(size),
          topRight: Radius.circular(size),
          bottomLeft: const Radius.circular(14),
          bottomRight: const Radius.circular(14),
        ),
        border: Border.all(color: ArhbooTheme.border, width: 1.2),
      ),
      child: Image.asset('assets/images/app-logo-1.png', fit: BoxFit.contain),
    );
  }
}

class ArhbooZariDivider extends StatelessWidget {
  const ArhbooZariDivider({super.key});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Container(
          width: 56,
          height: 1,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Colors.transparent, ArhbooTheme.goldDeep],
            ),
          ),
        ),
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 10),
          child: Text(
            '◆',
            style: TextStyle(color: ArhbooTheme.gold, fontSize: 11),
          ),
        ),
        Container(
          width: 56,
          height: 1,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [ArhbooTheme.goldDeep, Colors.transparent],
            ),
          ),
        ),
      ],
    );
  }
}

class ArhbooGoldButton extends StatelessWidget {
  final String label;
  final IconData? icon;
  final VoidCallback? onPressed;
  final bool isLoading;

  const ArhbooGoldButton({
    super.key,
    required this.label,
    this.icon,
    this.onPressed,
    this.isLoading = false,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      height: 50,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(30),
          gradient: const LinearGradient(
            colors: [ArhbooTheme.goldDeep, ArhbooTheme.gold, ArhbooTheme.goldDeep],
          ),
        ),
        child: ElevatedButton(
          onPressed: isLoading ? null : onPressed,
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.transparent,
            shadowColor: Colors.transparent,
            foregroundColor: const Color(0xFF14110B),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(30),
            ),
          ),
          child: isLoading
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: Color(0xFF14110B),
                  ),
                )
              : Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    if (icon != null) ...[
                      Icon(icon, size: 18),
                      const SizedBox(width: 8),
                    ],
                    Text(
                      label,
                      style: GoogleFonts.tajawal(
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                      ),
                    ),
                  ],
                ),
        ),
      ),
    );
  }
}

import 'package:flutter/material.dart';

class TitanBrand {
  static const deepCypress = Color(0xFF1B3B36);
  static const eucalyptusSage = Color(0xFF5C8374);
  static const burnishedGold = Color(0xFFD4AF37);
  static const alabasterStone = Color(0xFFF7F6F2);
  static const pureLinen = Color(0xFFFFFFFF);
  static const obsidianSlate = Color(0xFF1E242B);
  static const mutedMoss = Color(0xFF5A6562);

  static ThemeData theme() {
    final base = ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: deepCypress,
        primary: deepCypress,
        secondary: eucalyptusSage,
        tertiary: burnishedGold,
        surface: pureLinen,
        brightness: Brightness.light,
      ),
      scaffoldBackgroundColor: alabasterStone,
      appBarTheme: const AppBarTheme(
        backgroundColor: deepCypress,
        foregroundColor: alabasterStone,
        elevation: 0,
      ),
      floatingActionButtonTheme: const FloatingActionButtonThemeData(
        backgroundColor: eucalyptusSage,
        foregroundColor: pureLinen,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: pureLinen,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
      ),
    );
    return base.copyWith(
      textTheme: base.textTheme.apply(
        bodyColor: obsidianSlate,
        displayColor: deepCypress,
      ),
    );
  }
}

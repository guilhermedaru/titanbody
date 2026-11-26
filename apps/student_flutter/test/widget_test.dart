import 'package:flutter_test/flutter_test.dart';
import 'package:student_flutter/main.dart';

void main() {
  testWidgets('Student app boots', (tester) async {
    await tester.pumpWidget(const StudentApp());
    await tester.pump();
    expect(find.textContaining('Titanbody'), findsWidgets);
  });
}

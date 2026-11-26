import 'package:flutter_test/flutter_test.dart';
import 'package:instructor_flutter/main.dart';

void main() {
  testWidgets('Instructor app boots', (tester) async {
    await tester.pumpWidget(const InstructorApp());
    await tester.pump();
    expect(find.textContaining('Titanbody'), findsWidgets);
  });
}

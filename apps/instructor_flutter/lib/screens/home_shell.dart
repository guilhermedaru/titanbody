import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../main.dart';
import 'students_screen.dart';
import 'exercises_screen.dart';
import 'programs_screen.dart';
import 'attendance_screen.dart';
import 'medical_screen.dart';
import 'gain_control_screen.dart';

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int index = 0;

  static const titles = [
    'Students',
    'Exercises',
    'Programs',
    'Attendance',
    'Medical',
    'Gain',
  ];

  Widget _page(SessionController session) {
    switch (index) {
      case 0:
        return StudentsScreen(api: session.api);
      case 1:
        return ExercisesScreen(api: session.api);
      case 2:
        return ProgramsScreen(api: session.api);
      case 3:
        return AttendanceScreen(api: session.api);
      case 4:
        return MedicalScreen(api: session.api);
      default:
        return GainControlScreen(api: session.api);
    }
  }

  @override
  Widget build(BuildContext context) {
    final session = context.watch<SessionController>();

    return Scaffold(
      appBar: AppBar(
        title: Text('Titanbody · ${titles[index]}'),
        actions: [
          IconButton(
            tooltip: 'Sign out',
            onPressed: () => session.logout(),
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      // Build only the active tab so screens don't hit the API until opened.
      body: _page(session),
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (i) => setState(() => index = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.people_outline), label: 'Students'),
          NavigationDestination(icon: Icon(Icons.fitness_center), label: 'Exercises'),
          NavigationDestination(icon: Icon(Icons.list_alt), label: 'Programs'),
          NavigationDestination(icon: Icon(Icons.place_outlined), label: 'Attend'),
          NavigationDestination(icon: Icon(Icons.medical_services_outlined), label: 'Medical'),
          NavigationDestination(icon: Icon(Icons.monitor_weight_outlined), label: 'Gain'),
        ],
      ),
    );
  }
}

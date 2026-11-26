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

  @override
  Widget build(BuildContext context) {
    final session = context.watch<SessionController>();
    final pages = [
      StudentsScreen(api: session.api),
      ExercisesScreen(api: session.api),
      ProgramsScreen(api: session.api),
      AttendanceScreen(api: session.api),
      MedicalScreen(api: session.api),
      GainControlScreen(api: session.api),
    ];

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
      body: pages[index],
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

import 'package:flutter/material.dart';
import '../api/api_client.dart';
import 'student_form_screen.dart';
import 'program_form_screen.dart';
import 'exercise_detail_screen.dart';

class StudentDetailScreen extends StatefulWidget {
  const StudentDetailScreen({
    super.key,
    required this.api,
    required this.studentId,
  });

  final ApiClient api;
  final String studentId;

  @override
  State<StudentDetailScreen> createState() => _StudentDetailScreenState();
}

class _StudentDetailScreenState extends State<StudentDetailScreen> {
  late Future<Map<String, dynamic>> future;

  @override
  void initState() {
    super.initState();
    future = _load();
  }

  Future<Map<String, dynamic>> _load() async {
    final student =
        await widget.api.get('/students/${widget.studentId}') as Map<String, dynamic>;
    final programs = await widget.api
        .get('/programs?studentId=${widget.studentId}') as List<dynamic>;
    return {'student': student, 'programs': programs};
  }

  Future<void> _edit(Map<String, dynamic> student) async {
    final ok = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (_) => StudentFormScreen(api: widget.api, student: student),
      ),
    );
    if (ok == true) setState(() => future = _load());
  }

  Future<void> _newProgram(Map<String, dynamic> student) async {
    final ok = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (_) => ProgramFormScreen(
          api: widget.api,
          lockedStudentId: student['id'] as String,
          lockedStudentName: student['name'] as String?,
        ),
      ),
    );
    if (ok == true) setState(() => future = _load());
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Map<String, dynamic>>(
      future: future,
      builder: (context, snap) {
        if (snap.hasError) {
          return Scaffold(
            appBar: AppBar(title: const Text('Student')),
            body: Center(child: Text('${snap.error}')),
          );
        }
        if (!snap.hasData) {
          return const Scaffold(
            body: Center(child: CircularProgressIndicator()),
          );
        }
        final student = snap.data!['student'] as Map<String, dynamic>;
        final programs = snap.data!['programs'] as List<dynamic>;
        final user = student['user'] as Map<String, dynamic>?;
        Map<String, dynamic>? current;
        for (final raw in programs) {
          final p = raw as Map<String, dynamic>;
          if (p['active'] == true) {
            current = p;
            break;
          }
        }
        current ??= programs.isNotEmpty
            ? programs.first as Map<String, dynamic>
            : null;

        return Scaffold(
          appBar: AppBar(
            title: Text(student['name'] as String),
            actions: [
              IconButton(
                tooltip: 'Edit',
                icon: const Icon(Icons.edit_outlined),
                onPressed: () => _edit(student),
              ),
            ],
          ),
          floatingActionButton: FloatingActionButton.extended(
            onPressed: () => _newProgram(student),
            icon: const Icon(Icons.add),
            label: const Text('Program'),
          ),
          body: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Card(
                child: ListTile(
                  title: const Text('Profile'),
                  subtitle: Text(
                    [
                      if (user?['email'] != null) user!['email'],
                      'CPF ${student['cpf']}',
                      '${student['phone']} · WA ${student['whatsapp']}',
                      student['address'],
                      'Location: ${student['trainingLocation']}',
                      '${student['pricingType']} · ${student['pricingValue']}',
                    ].join('\n'),
                  ),
                  isThreeLine: true,
                ),
              ),
              const SizedBox(height: 12),
              Text('Current program', style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 8),
              if (current == null)
                const Text('No program yet.')
              else
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          current['name'] as String,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        Text(
                          '${current['durationValue']} ${current['durationUnit']}',
                        ),
                        for (final raw
                            in (current['lists'] as List<dynamic>? ?? []))
                          Builder(builder: (_) {
                            final list = raw as Map<String, dynamic>;
                            final items =
                                list['items'] as List<dynamic>? ?? [];
                            return Padding(
                              padding: const EdgeInsets.only(top: 8),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'List ${list['label']} (${items.length} exercises)',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w500,
                                    ),
                                  ),
                                  for (final rawItem in items)
                                    Builder(builder: (context) {
                                      final it = rawItem as Map;
                                      final exercise = it['exercise'] as Map?;
                                      return ListTile(
                                        contentPadding: EdgeInsets.zero,
                                        dense: true,
                                        title: Text(
                                          '• ${exercise?['name'] ?? '?'} — ${it['series']}×${it['reps']}',
                                        ),
                                        trailing: const Icon(Icons.chevron_right),
                                        onTap: exercise?['id'] == null
                                            ? null
                                            : () => Navigator.push(
                                                  context,
                                                  MaterialPageRoute(
                                                    builder: (_) =>
                                                        ExerciseDetailScreen(
                                                      api: widget.api,
                                                      exerciseId: exercise!['id']
                                                          as String,
                                                    ),
                                                  ),
                                                ),
                                      );
                                    }),
                                ],
                              ),
                            );
                          }),
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: () async {
                              final ok = await Navigator.push<bool>(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => ProgramFormScreen(
                                    api: widget.api,
                                    program: current,
                                    lockedStudentId: student['id'] as String,
                                    lockedStudentName:
                                        student['name'] as String?,
                                  ),
                                ),
                              );
                              if (ok == true) {
                                setState(() => future = _load());
                              }
                            },
                            child: const Text('Edit program'),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              if (programs.length > 1) ...[
                const SizedBox(height: 16),
                Text('All programs (${programs.length})',
                    style: Theme.of(context).textTheme.titleMedium),
                for (final raw in programs)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text((raw as Map)['name'] as String),
                    subtitle: Text(
                      '${(raw['lists'] as List?)?.length ?? 0} lists',
                    ),
                  ),
              ],
            ],
          ),
        );
      },
    );
  }
}

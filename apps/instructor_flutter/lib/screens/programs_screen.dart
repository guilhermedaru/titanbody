import 'package:flutter/material.dart';
import '../api/api_client.dart';
import 'exercise_detail_screen.dart';
import 'program_form_screen.dart';

class ProgramsScreen extends StatefulWidget {
  const ProgramsScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<ProgramsScreen> createState() => _ProgramsScreenState();
}

class _ProgramsScreenState extends State<ProgramsScreen> {
  late Future<List<dynamic>> future;

  @override
  void initState() {
    super.initState();
    future = _load();
  }

  Future<List<dynamic>> _load() async {
    final data = await widget.api.get('/programs');
    return data as List<dynamic>;
  }

  Future<void> _complete(String listId) async {
    await widget.api.post('/programs/lists/$listId/complete', {
      'note': 'Confirmed in instructor app',
    });
    setState(() => future = _load());
  }

  Future<void> _openForm({Map<String, dynamic>? program}) async {
    final ok = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (_) => ProgramFormScreen(api: widget.api, program: program),
      ),
    );
    if (ok == true) setState(() => future = _load());
  }

  Future<void> _delete(String id) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete program?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Delete')),
        ],
      ),
    );
    if (confirm != true) return;
    await widget.api.delete('/programs/$id');
    setState(() => future = _load());
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(),
        icon: const Icon(Icons.add),
        label: const Text('New program'),
      ),
      body: FutureBuilder<List<dynamic>>(
        future: future,
        builder: (context, snap) {
          if (snap.hasError) {
            return Center(child: Text('${snap.error}'));
          }
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final programs = snap.data!;
          if (programs.isEmpty) {
            return const Center(child: Text('No programs yet.'));
          }
          return ListView.builder(
            padding: const EdgeInsets.only(bottom: 88),
            itemCount: programs.length,
            itemBuilder: (context, i) {
              final p = programs[i] as Map<String, dynamic>;
              final student = p['student'] as Map<String, dynamic>?;
              final lists = (p['lists'] as List<dynamic>? ?? []);
              return ExpansionTile(
                title: Text(p['name'] as String),
                subtitle: Text(
                  '${student?['name']} · ${p['durationValue']} ${p['durationUnit']} · ${lists.length} lists',
                ),
                children: [
                  for (final raw in lists)
                    Builder(builder: (context) {
                      final list = raw as Map<String, dynamic>;
                      final completions =
                          (list['completions'] as List<dynamic>? ?? []).length;
                      final items = list['items'] as List<dynamic>? ?? [];
                      return Padding(
                        padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            ListTile(
                              contentPadding: EdgeInsets.zero,
                              title: Text(
                                'List ${list['label']} (${items.length} exercises)',
                              ),
                              subtitle: Text('Completions: $completions'),
                              trailing: TextButton(
                                onPressed: () =>
                                    _complete(list['id'] as String),
                                child: const Text('Done'),
                              ),
                            ),
                            for (final rawItem in items)
                              Builder(builder: (context) {
                                final it = rawItem as Map<String, dynamic>;
                                final exercise =
                                    it['exercise'] as Map<String, dynamic>?;
                                return ListTile(
                                  contentPadding: EdgeInsets.zero,
                                  dense: true,
                                  title: Text(
                                    '${exercise?['name'] ?? '?'} ${it['series']}×${it['reps']}',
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
                                                exerciseId:
                                                    exercise!['id'] as String,
                                              ),
                                            ),
                                          ),
                                );
                              }),
                          ],
                        ),
                      );
                    }),
                  OverflowBar(
                    children: [
                      TextButton(
                        onPressed: () => _openForm(program: p),
                        child: const Text('Edit'),
                      ),
                      TextButton(
                        onPressed: () => _delete(p['id'] as String),
                        child: const Text('Delete'),
                      ),
                    ],
                  ),
                ],
              );
            },
          );
        },
      ),
    );
  }
}

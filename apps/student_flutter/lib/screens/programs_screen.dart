import 'package:flutter/material.dart';
import '../api/api_client.dart';
import 'exercise_detail_screen.dart';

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
      'note': 'Confirmed in student app',
    });
    setState(() => future = _load());
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<dynamic>>(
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
          return const Center(child: Text('No programs assigned yet.'));
        }
        return ListView.builder(
          itemCount: programs.length,
          itemBuilder: (context, i) {
            final p = programs[i] as Map<String, dynamic>;
            final lists = p['lists'] as List<dynamic>? ?? [];
            return ExpansionTile(
              title: Text(p['name'] as String),
              subtitle: Text('${p['durationValue']} ${p['durationUnit']}'),
              children: [
                for (final raw in lists)
                  Builder(builder: (context) {
                    final list = raw as Map<String, dynamic>;
                    final n =
                        (list['completions'] as List<dynamic>? ?? []).length;
                    final items = list['items'] as List<dynamic>? ?? [];
                    return Padding(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          ListTile(
                            contentPadding: EdgeInsets.zero,
                            title: Text('List ${list['label']}'),
                            subtitle: Text('Done $n×'),
                            trailing: TextButton(
                              onPressed: () =>
                                  _complete(list['id'] as String),
                              child: const Text('Mark done'),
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
                                subtitle: exercise?['description'] != null
                                    ? Text(exercise!['description'] as String)
                                    : null,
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
              ],
            );
          },
        );
      },
    );
  }
}

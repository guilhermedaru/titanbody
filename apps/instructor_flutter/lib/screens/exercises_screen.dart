import 'package:flutter/material.dart';
import '../api/api_client.dart';
import 'exercise_detail_screen.dart';
import 'exercise_form_screen.dart';

class ExercisesScreen extends StatefulWidget {
  const ExercisesScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<ExercisesScreen> createState() => _ExercisesScreenState();
}

class _ExercisesScreenState extends State<ExercisesScreen> {
  List<Map<String, dynamic>> groups = [];
  String? l1;
  String? l2;
  late Future<List<dynamic>> future;

  @override
  void initState() {
    super.initState();
    future = _load();
    _loadGroups();
  }

  Future<void> _loadGroups() async {
    try {
      final mg = await widget.api.get('/muscle-groups') as List<dynamic>;
      if (!mounted) return;
      setState(() => groups = mg.cast<Map<String, dynamic>>());
    } catch (_) {
      // Keep screen usable if API is briefly unreachable.
    }
  }

  Future<List<dynamic>> _load() async {
    final qs = StringBuffer('/exercises?scope=all');
    if (l1 != null && l1!.isNotEmpty) qs.write('&muscleGroupL1=$l1');
    if (l2 != null && l2!.isNotEmpty) qs.write('&muscleGroupL2=$l2');
    final data = await widget.api.get(qs.toString());
    return data as List<dynamic>;
  }

  List<Map<String, dynamic>> get l2Options {
    if (l1 == null) return [];
    final g = groups.cast<Map<String, dynamic>?>().firstWhere(
          (x) => x?['id'] == l1,
          orElse: () => null,
        );
    return ((g?['children'] as List<dynamic>?) ?? [])
        .cast<Map<String, dynamic>>();
  }

  Future<void> _openForm({Map<String, dynamic>? exercise}) async {
    final ok = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (_) =>
            ExerciseFormScreen(api: widget.api, exercise: exercise),
      ),
    );
    if (ok == true) setState(() => future = _load());
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(),
        icon: const Icon(Icons.add),
        label: const Text('Custom'),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
            child: Row(
              children: [
                Expanded(
                  child: DropdownButtonFormField<String?>(
                    value: l1,
                    decoration: const InputDecoration(
                      labelText: 'Muscle L1',
                      isDense: true,
                    ),
                    items: [
                      const DropdownMenuItem(value: null, child: Text('Any')),
                      for (final g in groups)
                        DropdownMenuItem(
                          value: g['id'] as String,
                          child: Text(g['name'] as String),
                        ),
                    ],
                    onChanged: (v) => setState(() {
                      l1 = v;
                      l2 = null;
                      future = _load();
                    }),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: DropdownButtonFormField<String?>(
                    value: l2,
                    decoration: const InputDecoration(
                      labelText: 'Muscle L2',
                      isDense: true,
                    ),
                    items: [
                      const DropdownMenuItem(value: null, child: Text('Any')),
                      for (final c in l2Options)
                        DropdownMenuItem(
                          value: c['id'] as String,
                          child: Text(c['name'] as String),
                        ),
                    ],
                    onChanged: l1 == null
                        ? null
                        : (v) => setState(() {
                              l2 = v;
                              future = _load();
                            }),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: FutureBuilder<List<dynamic>>(
              future: future,
              builder: (context, snap) {
                if (snap.hasError) {
                  return Center(child: Text('${snap.error}'));
                }
                if (!snap.hasData) {
                  return const Center(child: CircularProgressIndicator());
                }
                final items = snap.data!;
                return ListView.builder(
                  padding: const EdgeInsets.only(bottom: 88),
                  itemCount: items.length,
                  itemBuilder: (context, i) {
                    final e = items[i] as Map<String, dynamic>;
                    final mg = e['muscleGroup'] as Map<String, dynamic>?;
                    final parent = mg?['parent'] as Map<String, dynamic>?;
                    final muscle = parent != null
                        ? '${parent['name']} → ${mg?['name']}'
                        : (mg?['name'] ?? '');
                    final custom = e['tenantId'] != null;
                    final gifUrl = e['gifUrl'] as String?;
                    return ListTile(
                      leading: gifUrl != null
                          ? SizedBox(
                              width: 48,
                              height: 48,
                              child: Image.network(
                                widget.api.mediaUrl(gifUrl)!,
                                fit: BoxFit.cover,
                                errorBuilder: (_, __, ___) =>
                                    const Icon(Icons.fitness_center),
                              ),
                            )
                          : const Icon(Icons.fitness_center),
                      title: Text(e['name'] as String),
                      subtitle: Text(
                        '$muscle · ${custom ? 'Custom' : 'Global'}\n${e['description']}',
                      ),
                      isThreeLine: true,
                      trailing: custom
                          ? IconButton(
                              icon: const Icon(Icons.edit_outlined),
                              onPressed: () => _openForm(exercise: e),
                            )
                          : null,
                      onTap: () async {
                        final changed = await Navigator.push<bool>(
                          context,
                          MaterialPageRoute(
                            builder: (_) => ExerciseDetailScreen(
                              api: widget.api,
                              exerciseId: e['id'] as String,
                            ),
                          ),
                        );
                        setState(() => future = _load());
                      },
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

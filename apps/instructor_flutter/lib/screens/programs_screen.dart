import 'package:flutter/material.dart';
import '../api/api_client.dart';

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

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<dynamic>>(
      future: future,
      builder: (context, snap) {
        if (!snap.hasData) {
          return const Center(child: CircularProgressIndicator());
        }
        final programs = snap.data!;
        return ListView.builder(
          itemCount: programs.length,
          itemBuilder: (context, i) {
            final p = programs[i] as Map<String, dynamic>;
            final student = p['student'] as Map<String, dynamic>?;
            final lists = (p['lists'] as List<dynamic>? ?? []);
            return ExpansionTile(
              title: Text(p['name'] as String),
              subtitle: Text(
                '${student?['name']} · ${p['durationValue']} ${p['durationUnit']}',
              ),
              children: [
                for (final raw in lists)
                  Builder(builder: (context) {
                    final list = raw as Map<String, dynamic>;
                    final completions =
                        (list['completions'] as List<dynamic>? ?? []).length;
                    return ListTile(
                      title: Text('List ${list['label']}'),
                      subtitle: Text('Completions: $completions'),
                      trailing: TextButton(
                        onPressed: () => _complete(list['id'] as String),
                        child: const Text('Done'),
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

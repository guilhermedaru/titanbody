import 'package:flutter/material.dart';
import '../api/api_client.dart';

class ExercisesScreen extends StatefulWidget {
  const ExercisesScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<ExercisesScreen> createState() => _ExercisesScreenState();
}

class _ExercisesScreenState extends State<ExercisesScreen> {
  late Future<List<dynamic>> future;

  @override
  void initState() {
    super.initState();
    future = _load();
  }

  Future<List<dynamic>> _load() async {
    final data = await widget.api.get('/exercises?scope=all');
    return data as List<dynamic>;
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<dynamic>>(
      future: future,
      builder: (context, snap) {
        if (!snap.hasData) {
          return const Center(child: CircularProgressIndicator());
        }
        final items = snap.data!;
        return ListView.builder(
          itemCount: items.length,
          itemBuilder: (context, i) {
            final e = items[i] as Map<String, dynamic>;
            final mg = e['muscleGroup'] as Map<String, dynamic>?;
            final parent = mg?['parent'] as Map<String, dynamic>?;
            final muscle = parent != null
                ? '${parent['name']} → ${mg?['name']}'
                : (mg?['name'] ?? '');
            return ListTile(
              title: Text(e['name'] as String),
              subtitle: Text(
                '$muscle · ${e['tenantId'] == null ? 'Global' : 'Custom'}\n${e['description']}',
              ),
              isThreeLine: true,
            );
          },
        );
      },
    );
  }
}

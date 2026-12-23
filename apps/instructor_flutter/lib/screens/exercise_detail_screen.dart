import 'package:flutter/material.dart';
import '../api/api_client.dart';
import '../widgets/exercise_media.dart';
import 'exercise_form_screen.dart';

class ExerciseDetailScreen extends StatefulWidget {
  const ExerciseDetailScreen({
    super.key,
    required this.api,
    required this.exerciseId,
  });

  final ApiClient api;
  final String exerciseId;

  @override
  State<ExerciseDetailScreen> createState() => _ExerciseDetailScreenState();
}

class _ExerciseDetailScreenState extends State<ExerciseDetailScreen> {
  late Future<Map<String, dynamic>> future;

  @override
  void initState() {
    super.initState();
    future = _load();
  }

  Future<Map<String, dynamic>> _load() async {
    final data = await widget.api.get('/exercises/${widget.exerciseId}');
    return data as Map<String, dynamic>;
  }

  String _muscle(Map<String, dynamic> ex) {
    final mg = ex['muscleGroup'] as Map<String, dynamic>?;
    final parent = mg?['parent'] as Map<String, dynamic>?;
    if (parent != null) return '${parent['name']} → ${mg?['name']}';
    return mg?['name'] as String? ?? '';
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Map<String, dynamic>>(
      future: future,
      builder: (context, snap) {
        final ex = snap.data;
        final custom = ex?['tenantId'] != null;
        return Scaffold(
          appBar: AppBar(
            title: Text(ex?['name'] as String? ?? 'Exercise'),
            actions: [
              if (custom)
                IconButton(
                  icon: const Icon(Icons.edit_outlined),
                  onPressed: () async {
                    final ok = await Navigator.push<bool>(
                      context,
                      MaterialPageRoute(
                        builder: (_) => ExerciseFormScreen(
                          api: widget.api,
                          exercise: ex,
                        ),
                      ),
                    );
                    if (ok == true && mounted) {
                      setState(() => future = _load());
                    }
                  },
                ),
            ],
          ),
          body: snap.hasError
              ? Center(child: Text('${snap.error}'))
              : ex == null
                  ? const Center(child: CircularProgressIndicator())
                  : ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        Text(
                          '${_muscle(ex)} · ${custom ? 'Custom' : 'Global'}',
                          style: TextStyle(color: Theme.of(context).hintColor),
                        ),
                        const SizedBox(height: 12),
                        ExerciseMediaView(
                          api: widget.api,
                          gifUrl: ex['gifUrl'] as String?,
                        ),
                        const SizedBox(height: 16),
                        Text(ex['description'] as String? ?? ''),
                      ],
                    ),
        );
      },
    );
  }
}

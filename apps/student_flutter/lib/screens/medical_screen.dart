import 'package:flutter/material.dart';
import '../api/api_client.dart';

class MedicalScreen extends StatefulWidget {
  const MedicalScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<MedicalScreen> createState() => _MedicalScreenState();
}

class _MedicalScreenState extends State<MedicalScreen> {
  late Future<List<dynamic>> future;

  @override
  void initState() {
    super.initState();
    future = _load();
  }

  Future<List<dynamic>> _load() async {
    return await widget.api.get('/medical/records') as List<dynamic>;
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<dynamic>>(
      future: future,
      builder: (context, snap) {
        if (!snap.hasData) {
          return const Center(child: CircularProgressIndicator());
        }
        final records = snap.data!;
        if (records.isEmpty) {
          return const Center(child: Text('No medical records yet'));
        }
        return ListView.builder(
          itemCount: records.length,
          itemBuilder: (context, i) {
            final r = records[i] as Map<String, dynamic>;
            final answers = r['answersJson'] as Map<String, dynamic>? ?? {};
            return ExpansionTile(
              title: Text((r['template'] as Map)['name'] as String),
              subtitle: Text(r['recordedAt'].toString()),
              children: [
                for (final e in answers.entries)
                  ListTile(
                    title: Text(e.key),
                    subtitle: Text('${e.value}'),
                  ),
              ],
            );
          },
        );
      },
    );
  }
}

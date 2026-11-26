import 'package:flutter/material.dart';
import '../api/api_client.dart';

class StudentsScreen extends StatefulWidget {
  const StudentsScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<StudentsScreen> createState() => _StudentsScreenState();
}

class _StudentsScreenState extends State<StudentsScreen> {
  late Future<List<dynamic>> future;

  @override
  void initState() {
    super.initState();
    future = _load();
  }

  Future<List<dynamic>> _load() async {
    final data = await widget.api.get('/students');
    return data as List<dynamic>;
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: () async {
        setState(() => future = _load());
        await future;
      },
      child: FutureBuilder<List<dynamic>>(
        future: future,
        builder: (context, snap) {
          if (snap.hasError) {
            return ListView(children: [ListTile(title: Text('${snap.error}'))]);
          }
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final students = snap.data!;
          return ListView.separated(
            itemCount: students.length,
            separatorBuilder: (_, _) => const Divider(height: 1),
            itemBuilder: (context, i) {
              final s = students[i] as Map<String, dynamic>;
              return ListTile(
                title: Text(s['name'] as String),
                subtitle: Text(
                  '${s['pricingType']} · ${s['pricingValue']} · ${s['trainingLocation']}',
                ),
              );
            },
          );
        },
      ),
    );
  }
}

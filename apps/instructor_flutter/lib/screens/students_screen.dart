import 'package:flutter/material.dart';
import '../api/api_client.dart';
import 'student_detail_screen.dart';
import 'student_form_screen.dart';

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

  Future<void> _openNew() async {
    final ok = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (_) => StudentFormScreen(api: widget.api),
      ),
    );
    if (ok == true) setState(() => future = _load());
  }

  Future<void> _openDetail(String id) async {
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) =>
            StudentDetailScreen(api: widget.api, studentId: id),
      ),
    );
    setState(() => future = _load());
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _openNew,
        icon: const Icon(Icons.person_add_alt_1),
        label: const Text('New student'),
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          setState(() => future = _load());
          await future;
        },
        child: FutureBuilder<List<dynamic>>(
          future: future,
          builder: (context, snap) {
            if (snap.hasError) {
              return ListView(
                children: [ListTile(title: Text('${snap.error}'))],
              );
            }
            if (!snap.hasData) {
              return const Center(child: CircularProgressIndicator());
            }
            final students = snap.data!;
            if (students.isEmpty) {
              return ListView(
                children: const [
                  SizedBox(height: 80),
                  Center(child: Text('No students yet. Tap New student.')),
                ],
              );
            }
            return ListView.separated(
              padding: const EdgeInsets.only(bottom: 88),
              itemCount: students.length,
              separatorBuilder: (_, _) => const Divider(height: 1),
              itemBuilder: (context, i) {
                final s = students[i] as Map<String, dynamic>;
                return ListTile(
                  title: Text(s['name'] as String),
                  subtitle: Text(
                    '${s['pricingType']} · ${s['pricingValue']} · ${s['trainingLocation']}',
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => _openDetail(s['id'] as String),
                );
              },
            );
          },
        ),
      ),
    );
  }
}

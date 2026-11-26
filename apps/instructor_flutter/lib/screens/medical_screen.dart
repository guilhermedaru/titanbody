import 'package:flutter/material.dart';
import '../api/api_client.dart';
import '../theme/brand.dart';

class MedicalScreen extends StatefulWidget {
  const MedicalScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<MedicalScreen> createState() => _MedicalScreenState();
}

class _MedicalScreenState extends State<MedicalScreen> {
  List<dynamic> students = [];
  List<dynamic> templates = [];
  List<dynamic> records = [];
  String? studentId;
  String? templateId;
  Map<String, TextEditingController> answers = {};
  String? message;
  String? error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  List<String> _itemsFor(String? id) {
    Map<String, dynamic>? t;
    for (final raw in templates) {
      final m = raw as Map<String, dynamic>;
      if (m['id'] == id) {
        t = m;
        break;
      }
    }
    final schema = t?['schemaJson'] as Map<String, dynamic>?;
    final items = schema?['items'] as List<dynamic>? ?? [];
    return items.map((e) => e.toString()).toList();
  }

  void _rebuildAnswers() {
    for (final c in answers.values) {
      c.dispose();
    }
    answers = {
      for (final item in _itemsFor(templateId)) item: TextEditingController(),
    };
  }

  Future<void> _load() async {
    try {
      final s = await widget.api.get('/students') as List<dynamic>;
      final t = await widget.api.get('/medical/templates') as List<dynamic>;
      setState(() {
        students = s;
        templates = t;
        studentId ??= s.isNotEmpty ? (s.first as Map)['id'] as String : null;
        templateId ??= t.isNotEmpty ? (t.first as Map)['id'] as String : null;
        _rebuildAnswers();
      });
      if (studentId != null) {
        final r = await widget.api
            .get('/medical/records?studentId=$studentId') as List<dynamic>;
        setState(() => records = r);
      }
    } catch (e) {
      setState(() => error = e.toString());
    }
  }

  Future<void> _save() async {
    setState(() {
      error = null;
      message = null;
    });
    try {
      await widget.api.post('/medical/records', {
        'studentId': studentId,
        'templateId': templateId,
        'answersJson': {
          for (final e in answers.entries) e.key: e.value.text,
        },
      });
      setState(() => message = 'Record saved');
      await _load();
    } catch (e) {
      setState(() => error = e.toString());
    }
  }

  @override
  void dispose() {
    for (final c in answers.values) {
      c.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        DropdownButtonFormField<String>(
          value: studentId,
          items: [
            for (final raw in students)
              DropdownMenuItem(
                value: (raw as Map)['id'] as String,
                child: Text(raw['name'] as String),
              ),
          ],
          onChanged: (v) {
            setState(() => studentId = v);
            _load();
          },
          decoration: const InputDecoration(labelText: 'Student'),
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          value: templateId,
          items: [
            for (final raw in templates)
              DropdownMenuItem(
                value: (raw as Map)['id'] as String,
                child: Text(
                  '${raw['name']}${raw['tenantId'] == null ? ' (default)' : ' (custom)'}',
                ),
              ),
          ],
          onChanged: (v) {
            setState(() {
              templateId = v;
              _rebuildAnswers();
            });
          },
          decoration: const InputDecoration(labelText: 'Template'),
        ),
        const SizedBox(height: 12),
        for (final entry in answers.entries)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: TextField(
              controller: entry.value,
              decoration: InputDecoration(labelText: entry.key),
            ),
          ),
        FilledButton(onPressed: _save, child: const Text('Save medical record')),
        if (message != null)
          Text(message!, style: const TextStyle(color: TitanBrand.eucalyptusSage)),
        if (error != null)
          Text(error!, style: const TextStyle(color: Colors.red)),
        const SizedBox(height: 20),
        Text('History', style: Theme.of(context).textTheme.titleMedium),
        for (final raw in records)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(((raw as Map)['template'] as Map)['name'] as String),
            subtitle: Text(raw['recordedAt'].toString()),
          ),
      ],
    );
  }
}

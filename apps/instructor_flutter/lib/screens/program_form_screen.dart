import 'package:flutter/material.dart';
import '../api/api_client.dart';

class _ItemDraft {
  _ItemDraft({this.exerciseId = '', this.series = '3', this.reps = '10', this.comment = ''});
  String exerciseId;
  String series;
  String reps;
  String comment;
}

class _ListDraft {
  _ListDraft({this.label = 'A', List<_ItemDraft>? items})
      : items = items ?? [_ItemDraft()];
  String label;
  List<_ItemDraft> items;
}

class ProgramFormScreen extends StatefulWidget {
  const ProgramFormScreen({
    super.key,
    required this.api,
    this.program,
    this.lockedStudentId,
    this.lockedStudentName,
  });

  final ApiClient api;
  final Map<String, dynamic>? program;
  final String? lockedStudentId;
  final String? lockedStudentName;

  @override
  State<ProgramFormScreen> createState() => _ProgramFormScreenState();
}

class _ProgramFormScreenState extends State<ProgramFormScreen> {
  final name = TextEditingController();
  String durationUnit = 'weeks';
  final durationValue = TextEditingController(text: '4');
  String? studentId;
  List<_ListDraft> lists = [_ListDraft()];
  List<Map<String, dynamic>> students = [];
  List<Map<String, dynamic>> exercises = [];
  bool loading = true;
  bool saving = false;
  String? error;

  bool get isEdit => widget.program != null;

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    try {
      final s = await widget.api.get('/students') as List<dynamic>;
      final e = await widget.api.get('/exercises?scope=all') as List<dynamic>;
      students = s.cast<Map<String, dynamic>>();
      exercises = e.cast<Map<String, dynamic>>();
      studentId = widget.lockedStudentId ??
          (widget.program?['studentId'] as String?) ??
          (widget.program?['student'] is Map
              ? (widget.program!['student'] as Map)['id'] as String?
              : null) ??
          (students.isNotEmpty ? students.first['id'] as String : null);

      final firstEx = exercises.isNotEmpty ? exercises.first['id'] as String : '';
      if (widget.program != null) {
        final p = widget.program!;
        name.text = p['name'] as String? ?? '';
        durationUnit = p['durationUnit'] as String? ?? 'weeks';
        durationValue.text = '${p['durationValue'] ?? 4}';
        final rawLists = p['lists'] as List<dynamic>? ?? [];
        if (rawLists.isNotEmpty) {
          lists = rawLists.map((raw) {
            final list = raw as Map<String, dynamic>;
            final items = (list['items'] as List<dynamic>? ?? []).map((it) {
              final m = it as Map<String, dynamic>;
              return _ItemDraft(
                exerciseId: m['exerciseId'] as String? ??
                    (m['exercise'] is Map
                        ? (m['exercise'] as Map)['id'] as String? ?? firstEx
                        : firstEx),
                series: '${m['series'] ?? 3}',
                reps: m['reps'] as String? ?? '10',
                comment: m['comment'] as String? ?? '',
              );
            }).toList();
            return _ListDraft(
              label: list['label'] as String? ?? 'A',
              items: items.isEmpty ? [_ItemDraft(exerciseId: firstEx)] : items,
            );
          }).toList();
        }
      } else {
        name.text = 'Program';
        lists = [
          _ListDraft(items: [_ItemDraft(exerciseId: firstEx)]),
        ];
      }
    } catch (e) {
      error = e.toString();
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  void dispose() {
    name.dispose();
    durationValue.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (studentId == null || studentId!.isEmpty) {
      setState(() => error = 'Select a student');
      return;
    }
    setState(() {
      saving = true;
      error = null;
    });
    final body = {
      'studentId': studentId,
      'name': name.text.trim(),
      'durationUnit': durationUnit,
      'durationValue': int.parse(durationValue.text.trim()),
      'lists': lists
          .map(
            (l) => {
              'label': l.label,
              'items': l.items
                  .map(
                    (it) => {
                      'exerciseId': it.exerciseId,
                      'series': int.parse(it.series),
                      'reps': it.reps,
                      if (it.comment.trim().isNotEmpty) 'comment': it.comment.trim(),
                    },
                  )
                  .toList(),
            },
          )
          .toList(),
    };
    try {
      if (isEdit) {
        // studentId not changeable via update DTO — strip it
        body.remove('studentId');
        await widget.api.patch('/programs/${widget.program!['id']}', body);
      } else {
        await widget.api.post('/programs', body);
      }
      if (!mounted) return;
      Navigator.pop(context, true);
    } catch (e) {
      setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final firstEx = exercises.isNotEmpty ? exercises.first['id'] as String : '';

    return Scaffold(
      appBar: AppBar(title: Text(isEdit ? 'Edit program' : 'New program')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (widget.lockedStudentId != null)
            ListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Student'),
              subtitle: Text(widget.lockedStudentName ?? widget.lockedStudentId!),
            )
          else
            DropdownButtonFormField<String>(
              value: studentId,
              decoration: const InputDecoration(labelText: 'Student'),
              items: [
                for (final s in students)
                  DropdownMenuItem(
                    value: s['id'] as String,
                    child: Text(s['name'] as String),
                  ),
              ],
              onChanged: isEdit
                  ? null
                  : (v) => setState(() => studentId = v),
            ),
          const SizedBox(height: 12),
          TextFormField(
            controller: name,
            decoration: const InputDecoration(labelText: 'Name'),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  value: durationUnit,
                  decoration: const InputDecoration(labelText: 'Unit'),
                  items: const [
                    DropdownMenuItem(value: 'weeks', child: Text('Weeks')),
                    DropdownMenuItem(value: 'cycles', child: Text('Cycles')),
                  ],
                  onChanged: (v) => setState(() => durationUnit = v ?? 'weeks'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextFormField(
                  controller: durationValue,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Duration'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Text('Lists', style: Theme.of(context).textTheme.titleMedium),
          for (var li = 0; li < lists.length; li++) ...[
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: TextFormField(
                            initialValue: lists[li].label,
                            decoration: const InputDecoration(labelText: 'List label'),
                            onChanged: (v) => lists[li].label = v,
                          ),
                        ),
                        if (lists.length > 1)
                          IconButton(
                            onPressed: () => setState(() => lists.removeAt(li)),
                            icon: const Icon(Icons.delete_outline),
                          ),
                      ],
                    ),
                    for (var ii = 0; ii < lists[li].items.length; ii++) ...[
                      const SizedBox(height: 8),
                      DropdownButtonFormField<String>(
                        value: lists[li].items[ii].exerciseId.isEmpty
                            ? firstEx
                            : lists[li].items[ii].exerciseId,
                        decoration: const InputDecoration(labelText: 'Exercise'),
                        items: [
                          for (final ex in exercises)
                            DropdownMenuItem(
                              value: ex['id'] as String,
                              child: Text(ex['name'] as String),
                            ),
                        ],
                        onChanged: (v) => setState(
                          () => lists[li].items[ii].exerciseId = v ?? firstEx,
                        ),
                      ),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              initialValue: lists[li].items[ii].series,
                              decoration: const InputDecoration(labelText: 'Series'),
                              keyboardType: TextInputType.number,
                              onChanged: (v) => lists[li].items[ii].series = v,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: TextFormField(
                              initialValue: lists[li].items[ii].reps,
                              decoration: const InputDecoration(labelText: 'Reps'),
                              onChanged: (v) => lists[li].items[ii].reps = v,
                            ),
                          ),
                          if (lists[li].items.length > 1)
                            IconButton(
                              onPressed: () => setState(
                                () => lists[li].items.removeAt(ii),
                              ),
                              icon: const Icon(Icons.remove_circle_outline),
                            ),
                        ],
                      ),
                    ],
                    Align(
                      alignment: Alignment.centerLeft,
                      child: TextButton.icon(
                        onPressed: () => setState(
                          () => lists[li].items.add(_ItemDraft(exerciseId: firstEx)),
                        ),
                        icon: const Icon(Icons.add),
                        label: const Text('Exercise'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
          TextButton.icon(
            onPressed: () => setState(() {
              lists.add(
                _ListDraft(
                  label: String.fromCharCode(65 + lists.length),
                  items: [_ItemDraft(exerciseId: firstEx)],
                ),
              );
            }),
            icon: const Icon(Icons.playlist_add),
            label: const Text('Another list'),
          ),
          if (error != null)
            Text(error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: saving ? null : _save,
            child: Text(saving ? 'Saving…' : (isEdit ? 'Save changes' : 'Create program')),
          ),
        ],
      ),
    );
  }
}

import 'dart:typed_data';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import '../api/api_client.dart';
import '../widgets/exercise_media.dart';

class ExerciseFormScreen extends StatefulWidget {
  const ExerciseFormScreen({
    super.key,
    required this.api,
    this.exercise,
  });

  final ApiClient api;
  final Map<String, dynamic>? exercise;

  @override
  State<ExerciseFormScreen> createState() => _ExerciseFormScreenState();
}

class _ExerciseFormScreenState extends State<ExerciseFormScreen> {
  final name = TextEditingController();
  final description = TextEditingController();
  List<Map<String, dynamic>> groups = [];
  String? l1;
  String? l2;
  bool loading = true;
  bool saving = false;
  String? error;
  String? existingGifUrl;
  Uint8List? mediaBytes;
  String? mediaName;

  bool get isEdit => widget.exercise != null;

  List<Map<String, dynamic>> get l2Options {
    if (l1 == null) return [];
    final g = groups.cast<Map<String, dynamic>?>().firstWhere(
          (x) => x?['id'] == l1,
          orElse: () => null,
        );
    return ((g?['children'] as List<dynamic>?) ?? [])
        .cast<Map<String, dynamic>>();
  }

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    try {
      final mg = await widget.api.get('/muscle-groups') as List<dynamic>;
      groups = mg.cast<Map<String, dynamic>>();
      final ex = widget.exercise;
      if (ex != null) {
        name.text = ex['name'] as String? ?? '';
        description.text = ex['description'] as String? ?? '';
        existingGifUrl = ex['gifUrl'] as String?;
        final mgMap = ex['muscleGroup'] as Map<String, dynamic>?;
        final parent = mgMap?['parent'] as Map<String, dynamic>?;
        if (parent != null) {
          l1 = parent['id'] as String?;
          l2 = mgMap?['id'] as String?;
        } else {
          l1 = mgMap?['id'] as String?;
        }
      } else if (groups.isNotEmpty) {
        l1 = groups.first['id'] as String;
        final kids = groups.first['children'] as List<dynamic>? ?? [];
        if (kids.isNotEmpty) {
          l2 = (kids.first as Map)['id'] as String;
        }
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
    description.dispose();
    super.dispose();
  }

  Future<void> _pickMedia() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: const ['gif', 'mp4', 'webm'],
      withData: true,
    );
    if (result == null || result.files.isEmpty) return;
    final file = result.files.first;
    final bytes = file.bytes;
    if (bytes == null) {
      setState(() => error = 'Could not read the selected file');
      return;
    }
    setState(() {
      mediaBytes = bytes;
      mediaName = file.name;
      error = null;
    });
  }

  Future<void> _save() async {
    final muscleGroupId = l2 ?? l1;
    if (muscleGroupId == null) {
      setState(() => error = 'Select muscle L1/L2');
      return;
    }
    setState(() {
      saving = true;
      error = null;
    });
    final body = {
      'name': name.text.trim(),
      'description': description.text.trim(),
      'muscleGroupId': muscleGroupId,
    };
    try {
      late final String id;
      if (isEdit) {
        id = widget.exercise!['id'] as String;
        await widget.api.patch('/exercises/$id', body);
      } else {
        final created =
            await widget.api.post('/exercises', body) as Map<String, dynamic>;
        id = created['id'] as String;
      }
      if (mediaBytes != null && mediaName != null) {
        await widget.api.uploadMedia(id, mediaBytes!, mediaName!);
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
    return Scaffold(
      appBar: AppBar(
        title: Text(isEdit ? 'Edit exercise' : 'New custom exercise'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextFormField(
            controller: name,
            decoration: const InputDecoration(labelText: 'Name'),
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: description,
            maxLines: 3,
            decoration: const InputDecoration(labelText: 'Description'),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            value: l1,
            decoration: const InputDecoration(labelText: 'Muscle L1'),
            items: [
              for (final g in groups)
                DropdownMenuItem(
                  value: g['id'] as String,
                  child: Text(g['name'] as String),
                ),
            ],
            onChanged: (v) => setState(() {
              l1 = v;
              l2 = null;
              final kids = l2Options;
              if (kids.isNotEmpty) l2 = kids.first['id'] as String;
            }),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            value: l2,
            decoration: const InputDecoration(labelText: 'Muscle L2'),
            items: [
              for (final c in l2Options)
                DropdownMenuItem(
                  value: c['id'] as String,
                  child: Text(c['name'] as String),
                ),
            ],
            onChanged: (v) => setState(() => l2 = v),
          ),
          const SizedBox(height: 16),
          Text('Execution GIF or video', style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: 8),
          if (mediaBytes == null)
            ExerciseMediaView(api: widget.api, gifUrl: existingGifUrl, height: 160)
          else
            Text('Selected: $mediaName'),
          const SizedBox(height: 8),
          OutlinedButton.icon(
            onPressed: saving ? null : _pickMedia,
            icon: const Icon(Icons.attach_file),
            label: Text(mediaName == null ? 'Choose GIF, MP4, or WebM' : 'Change file'),
          ),
          Text(
            'GIF preferred (max 8 MB). MP4/WebM also accepted (max 20 MB).',
            style: TextStyle(color: Theme.of(context).hintColor, fontSize: 12),
          ),
          if (error != null) ...[
            const SizedBox(height: 12),
            Text(error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
          ],
          const SizedBox(height: 20),
          FilledButton(
            onPressed: saving ? null : _save,
            child: Text(saving ? 'Saving…' : (isEdit ? 'Save changes' : 'Create')),
          ),
        ],
      ),
    );
  }
}

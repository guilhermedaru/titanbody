import 'package:flutter/material.dart';
import '../api/api_client.dart';
import '../theme/brand.dart';

class AttendanceScreen extends StatefulWidget {
  const AttendanceScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<AttendanceScreen> createState() => _AttendanceScreenState();
}

class _AttendanceScreenState extends State<AttendanceScreen> {
  List<dynamic> students = [];
  List<dynamic> checkIns = [];
  List<dynamic> pending = [];
  String? studentId;
  final lat = TextEditingController(text: '-23.5505');
  final lng = TextEditingController(text: '-46.6333');
  bool asReposition = false;
  String? missedClassId;
  String? message;
  String? error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final s = await widget.api.get('/students') as List<dynamic>;
      setState(() {
        students = s;
        studentId ??= s.isNotEmpty ? (s.first as Map)['id'] as String : null;
      });
      if (studentId != null) {
        final cis = await widget.api
            .get('/attendance/check-ins?studentId=$studentId') as List<dynamic>;
        final pend = await widget.api.get(
          '/attendance/pending-repositions?studentId=$studentId',
        ) as Map<String, dynamic>;
        setState(() {
          checkIns = cis;
          pending = (pend['pending'] as List<dynamic>? ?? []);
          missedClassId = pending.isNotEmpty
              ? (pending.first as Map)['id'] as String
              : null;
        });
      }
    } catch (e) {
      setState(() => error = e.toString());
    }
  }

  Future<void> _checkIn() async {
    setState(() {
      error = null;
      message = null;
    });
    try {
      await widget.api.post('/attendance/check-ins', {
        'studentId': studentId,
        'latitude': double.tryParse(lat.text),
        'longitude': double.tryParse(lng.text),
        if (asReposition) 'isReposition': true,
        if (asReposition) 'missedClassId': missedClassId,
      });
      setState(() => message = 'Check-in recorded');
      await _load();
    } catch (e) {
      setState(() => error = e.toString());
    }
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
        const SizedBox(height: 12),
        TextField(controller: lat, decoration: const InputDecoration(labelText: 'Latitude')),
        const SizedBox(height: 8),
        TextField(controller: lng, decoration: const InputDecoration(labelText: 'Longitude')),
        if (pending.isNotEmpty) ...[
          SwitchListTile(
            title: const Text('This is a reposition'),
            value: asReposition,
            onChanged: (v) => setState(() => asReposition = v),
          ),
          if (asReposition)
            DropdownButtonFormField<String>(
              value: missedClassId,
              items: [
                for (final raw in pending)
                  DropdownMenuItem(
                    value: (raw as Map)['id'] as String,
                    child: Text('Missed ${raw['missedAt']}'),
                  ),
              ],
              onChanged: (v) => setState(() => missedClassId = v),
              decoration: const InputDecoration(labelText: 'Missed class'),
            ),
        ],
        const SizedBox(height: 12),
        FilledButton(onPressed: _checkIn, child: const Text('Check in')),
        if (message != null)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(message!, style: const TextStyle(color: TitanBrand.eucalyptusSage)),
          ),
        if (error != null)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(error!, style: const TextStyle(color: Colors.red)),
          ),
        const SizedBox(height: 24),
        Text('Recent check-ins', style: Theme.of(context).textTheme.titleMedium),
        for (final raw in checkIns)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text((raw as Map)['checkedInAt'].toString()),
            subtitle: Text(
              raw['isReposition'] == true ? 'Reposition' : 'Regular',
            ),
          ),
      ],
    );
  }
}

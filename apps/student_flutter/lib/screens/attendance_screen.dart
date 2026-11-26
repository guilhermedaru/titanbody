import 'package:flutter/material.dart';
import '../api/api_client.dart';

class AttendanceScreen extends StatefulWidget {
  const AttendanceScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<AttendanceScreen> createState() => _AttendanceScreenState();
}

class _AttendanceScreenState extends State<AttendanceScreen> {
  late Future<Map<String, List<dynamic>>> future;

  @override
  void initState() {
    super.initState();
    future = _load();
  }

  Future<Map<String, List<dynamic>>> _load() async {
    final checkIns = await widget.api.get('/attendance/check-ins') as List<dynamic>;
    final missed = await widget.api.get('/attendance/missed') as List<dynamic>;
    return {'checkIns': checkIns, 'missed': missed};
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Map<String, List<dynamic>>>(
      future: future,
      builder: (context, snap) {
        if (!snap.hasData) {
          return const Center(child: CircularProgressIndicator());
        }
        final checkIns = snap.data!['checkIns']!;
        final missed = snap.data!['missed']!;
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('Check-ins', style: Theme.of(context).textTheme.titleMedium),
            for (final raw in checkIns)
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text((raw as Map)['checkedInAt'].toString()),
                subtitle: Text(
                  raw['isReposition'] == true ? 'Reposition' : 'Class',
                ),
              ),
            const SizedBox(height: 16),
            Text('Missed & repositions',
                style: Theme.of(context).textTheme.titleMedium),
            for (final raw in missed)
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text('Missed ${(raw as Map)['missedAt']}'),
                subtitle: Text(
                  raw['repositioned'] == true
                      ? 'Repositioned'
                      : 'Open${raw['repositionAt'] != null ? ' · planned ${raw['repositionAt']}' : ''}',
                ),
              ),
          ],
        );
      },
    );
  }
}

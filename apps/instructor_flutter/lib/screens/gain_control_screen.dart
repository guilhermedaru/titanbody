import 'package:flutter/material.dart';
import '../api/api_client.dart';
import '../theme/brand.dart';

class GainControlScreen extends StatefulWidget {
  const GainControlScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<GainControlScreen> createState() => _GainControlScreenState();
}

class _GainControlScreenState extends State<GainControlScreen> {
  bool entitled = false;
  List<dynamic> students = [];
  List<dynamic> measurements = [];
  String? studentId;
  String? fromId;
  String? toId;
  List<dynamic> compareRows = [];
  final weight = TextEditingController();
  final waist = TextEditingController();
  final leftArm = TextEditingController();
  String? message;
  String? error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final status =
          await widget.api.get('/gain-control/status') as Map<String, dynamic>;
      final s = await widget.api.get('/students') as List<dynamic>;
      setState(() {
        entitled = status['entitled'] == true;
        students = s;
        studentId ??= s.isNotEmpty ? (s.first as Map)['id'] as String : null;
      });
      if (entitled && studentId != null) {
        final list = await widget.api.get(
          '/gain-control/measurements?studentId=$studentId',
        ) as Map<String, dynamic>;
        final ms = list['measurements'] as List<dynamic>? ?? [];
        setState(() {
          measurements = ms;
          if (ms.length >= 2) {
            fromId = (ms.last as Map)['id'] as String;
            toId = (ms.first as Map)['id'] as String;
          }
        });
      }
    } catch (e) {
      setState(() => error = e.toString());
    }
  }

  Future<void> _toggle(bool active) async {
    setState(() {
      error = null;
      message = null;
    });
    try {
      await widget.api.patch('/entitlements/modules', {
        'module': 'gain_control',
        'active': active,
      });
      setState(() => message = active ? 'Module enabled' : 'Module disabled');
      await _load();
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
      final metrics = <String, dynamic>{};
      if (weight.text.isNotEmpty) metrics['weightKg'] = double.parse(weight.text);
      if (waist.text.isNotEmpty) metrics['waistCm'] = double.parse(waist.text);
      if (leftArm.text.isNotEmpty) {
        metrics['leftArmCm'] = double.parse(leftArm.text);
      }
      await widget.api.post('/gain-control/measurements', {
        'studentId': studentId,
        'metrics': metrics,
      });
      setState(() => message = 'Measurement saved');
      await _load();
    } catch (e) {
      setState(() => error = e.toString());
    }
  }

  Future<void> _compare() async {
    if (studentId == null || fromId == null || toId == null) return;
    try {
      final res = await widget.api.get(
        '/gain-control/compare?studentId=$studentId&fromId=$fromId&toId=$toId',
      ) as Map<String, dynamic>;
      final cmp = res['comparison'] as Map<String, dynamic>?;
      setState(() {
        compareRows = cmp?['rows'] as List<dynamic>? ?? [];
      });
    } catch (e) {
      setState(() => error = e.toString());
    }
  }

  @override
  void dispose() {
    weight.dispose();
    waist.dispose();
    leftArm.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: Text(entitled ? 'Module active' : 'Module inactive'),
          trailing: Switch(
            value: entitled,
            onChanged: (v) => _toggle(v),
          ),
        ),
        if (error != null)
          Text(error!, style: const TextStyle(color: Colors.red)),
        if (message != null)
          Text(message!,
              style: const TextStyle(color: TitanBrand.eucalyptusSage)),
        if (!entitled)
          const Text(
            'Enable Gain Control to record and compare measurements.',
            style: TextStyle(color: TitanBrand.mutedMoss),
          )
        else ...[
          DropdownButtonFormField<String>(
            initialValue: studentId,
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
          TextField(
            controller: weight,
            decoration: const InputDecoration(labelText: 'Weight kg'),
            keyboardType: TextInputType.number,
          ),
          TextField(
            controller: waist,
            decoration: const InputDecoration(labelText: 'Waist cm'),
            keyboardType: TextInputType.number,
          ),
          TextField(
            controller: leftArm,
            decoration: const InputDecoration(labelText: 'Left arm cm'),
            keyboardType: TextInputType.number,
          ),
          const SizedBox(height: 8),
          FilledButton(onPressed: _save, child: const Text('Save measurement')),
          const SizedBox(height: 16),
          Text('History', style: Theme.of(context).textTheme.titleMedium),
          for (final raw in measurements)
            ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text((raw as Map)['recordedAt'].toString()),
              subtitle: Text('${raw['metricsJson']}'),
            ),
          if (measurements.length >= 2) ...[
            const SizedBox(height: 8),
            FilledButton.tonal(
              onPressed: _compare,
              child: const Text('Compare oldest → newest'),
            ),
            for (final raw in compareRows)
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text((raw as Map)['metric'].toString()),
                subtitle: Text(
                  '${raw['from']} → ${raw['to']}  (Δ ${raw['delta']})',
                ),
              ),
          ],
        ],
      ],
    );
  }
}

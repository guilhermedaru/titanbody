import 'package:flutter/material.dart';
import '../api/api_client.dart';
import '../theme/brand.dart';

class GainControlScreen extends StatefulWidget {
  const GainControlScreen({
    super.key,
    required this.api,
    required this.active,
  });

  final ApiClient api;
  final bool active;

  @override
  State<GainControlScreen> createState() => _GainControlScreenState();
}

class _GainControlScreenState extends State<GainControlScreen> {
  List<dynamic> measurements = [];
  List<dynamic> compareRows = [];
  String? rangeLabel;
  String? error;

  @override
  void initState() {
    super.initState();
    if (widget.active) {
      _load();
    }
  }

  @override
  void didUpdateWidget(covariant GainControlScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.active && !oldWidget.active) {
      _load();
    }
  }

  Future<void> _load() async {
    try {
      final status =
          await widget.api.get('/gain-control/status') as Map<String, dynamic>;
      if (status['entitled'] != true) return;
      final list = await widget.api.get('/gain-control/measurements')
          as Map<String, dynamic>;
      final ms = list['measurements'] as List<dynamic>? ?? [];
      setState(() => measurements = ms);
      if (ms.length >= 2) {
        final students = await widget.api.get('/students') as List<dynamic>;
        if (students.isEmpty) return;
        final sid = (students.first as Map)['id'];
        final from = ms.last as Map;
        final to = ms.first as Map;
        final cmp = await widget.api.get(
          '/gain-control/compare?studentId=$sid&fromId=${from['id']}&toId=${to['id']}',
        ) as Map<String, dynamic>;
        final comparison = cmp['comparison'] as Map<String, dynamic>?;
        if (comparison != null) {
          setState(() {
            compareRows = comparison['rows'] as List<dynamic>? ?? [];
            rangeLabel =
                '${comparison['from']['recordedAt']} → ${comparison['to']['recordedAt']}';
          });
        }
      }
    } catch (e) {
      setState(() => error = e.toString());
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.active) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.lock_outline,
                  size: 48,
                  color: TitanBrand.mutedMoss.withValues(alpha: 0.7)),
              const SizedBox(height: 12),
              Text(
                'Gain Control',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      color: TitanBrand.deepCypress,
                    ),
              ),
              const SizedBox(height: 8),
              const Text(
                'This module is inactive for your instructor’s plan. Measurements and comparisons stay unavailable until it is enabled.',
                textAlign: TextAlign.center,
                style: TextStyle(color: TitanBrand.mutedMoss),
              ),
            ],
          ),
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (error != null)
          Text(error!, style: const TextStyle(color: Colors.red)),
        Text('History', style: Theme.of(context).textTheme.titleMedium),
        for (final raw in measurements)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text((raw as Map)['recordedAt'].toString()),
            subtitle: Text('${raw['metricsJson']}'),
          ),
        if (measurements.isEmpty)
          const Text('No measurements yet.',
              style: TextStyle(color: TitanBrand.mutedMoss)),
        if (compareRows.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text('Comparison', style: Theme.of(context).textTheme.titleMedium),
          if (rangeLabel != null)
            Text(rangeLabel!,
                style: const TextStyle(color: TitanBrand.mutedMoss)),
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
    );
  }
}

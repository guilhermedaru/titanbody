import 'package:flutter/material.dart';
import '../theme/brand.dart';

/// Gain Control is module-gated. When the instructor lacks the module,
/// the UI remains visible but inactive (per product requirements).
class GainControlScreen extends StatelessWidget {
  const GainControlScreen({super.key, required this.active});
  final bool active;

  @override
  Widget build(BuildContext context) {
    if (active) {
      return const Center(
        child: Text('Gain Control measurements will appear here.'),
      );
    }
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.lock_outline, size: 48, color: TitanBrand.mutedMoss.withValues(alpha: 0.7)),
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
}

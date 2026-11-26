import 'package:flutter/material.dart';
import '../api/api_client.dart';
import '../theme/brand.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key, required this.api});
  final ApiClient api;

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late Future<Map<String, dynamic>?> future;

  @override
  void initState() {
    super.initState();
    future = _load();
  }

  Future<Map<String, dynamic>?> _load() async {
    final list = await widget.api.get('/students') as List<dynamic>;
    if (list.isEmpty) return null;
    return list.first as Map<String, dynamic>;
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Map<String, dynamic>?>(
      future: future,
      builder: (context, snap) {
        if (!snap.hasData) {
          return const Center(child: CircularProgressIndicator());
        }
        final s = snap.data;
        if (s == null) {
          return const Center(child: Text('No profile'));
        }
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text(
              s['name'] as String,
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    color: TitanBrand.deepCypress,
                    fontWeight: FontWeight.bold,
                  ),
            ),
            const SizedBox(height: 8),
            Text('Trains at ${s['trainingLocation']}',
                style: const TextStyle(color: TitanBrand.mutedMoss)),
            Text('Plan: ${s['pricingType']} · ${s['pricingValue']}',
                style: const TextStyle(color: TitanBrand.mutedMoss)),
            const SizedBox(height: 8),
            Text('WhatsApp: ${s['whatsapp']}'),
            Text('Address: ${s['address']}'),
          ],
        );
      },
    );
  }
}

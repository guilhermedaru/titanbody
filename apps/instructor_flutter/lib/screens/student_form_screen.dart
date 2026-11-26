import 'package:flutter/material.dart';
import '../api/api_client.dart';

class StudentFormScreen extends StatefulWidget {
  const StudentFormScreen({
    super.key,
    required this.api,
    this.student,
  });

  final ApiClient api;
  final Map<String, dynamic>? student;

  @override
  State<StudentFormScreen> createState() => _StudentFormScreenState();
}

class _StudentFormScreenState extends State<StudentFormScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController name;
  late final TextEditingController birthday;
  late final TextEditingController cpf;
  late final TextEditingController phone;
  late final TextEditingController whatsapp;
  late final TextEditingController address;
  late final TextEditingController trainingLocation;
  late final TextEditingController pricingValue;
  String pricingType = 'monthly';
  bool saving = false;
  String? error;
  Map<String, dynamic>? credentials;

  bool get isEdit => widget.student != null;

  @override
  void initState() {
    super.initState();
    final s = widget.student;
    name = TextEditingController(text: s?['name'] as String? ?? '');
    final bday = s?['birthday'] as String?;
    birthday = TextEditingController(
      text: bday != null ? bday.substring(0, 10) : '2000-01-01',
    );
    cpf = TextEditingController(text: s?['cpf'] as String? ?? '');
    phone = TextEditingController(text: s?['phone'] as String? ?? '');
    whatsapp = TextEditingController(text: s?['whatsapp'] as String? ?? '');
    address = TextEditingController(text: s?['address'] as String? ?? '');
    trainingLocation =
        TextEditingController(text: s?['trainingLocation'] as String? ?? '');
    pricingValue = TextEditingController(
      text: s?['pricingValue']?.toString() ?? '400',
    );
    pricingType = s?['pricingType'] as String? ?? 'monthly';
  }

  @override
  void dispose() {
    name.dispose();
    birthday.dispose();
    cpf.dispose();
    phone.dispose();
    whatsapp.dispose();
    address.dispose();
    trainingLocation.dispose();
    pricingValue.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      saving = true;
      error = null;
    });
    final body = {
      'name': name.text.trim(),
      'birthday': birthday.text.trim(),
      'cpf': cpf.text.trim(),
      'phone': phone.text.trim(),
      'whatsapp': whatsapp.text.trim(),
      'address': address.text.trim(),
      'trainingLocation': trainingLocation.text.trim(),
      'pricingType': pricingType,
      'pricingValue': num.parse(pricingValue.text.trim()),
    };
    try {
      if (isEdit) {
        await widget.api.patch('/students/${widget.student!['id']}', body);
        if (!mounted) return;
        Navigator.pop(context, true);
      } else {
        final res = await widget.api.post('/students', body) as Map<String, dynamic>;
        setState(() {
          credentials = res['credentials'] as Map<String, dynamic>?;
        });
      }
    } catch (e) {
      setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (credentials != null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Student created')),
        body: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Portal credentials:'),
              const SizedBox(height: 8),
              SelectableText(
                '${credentials!['email']} / ${credentials!['temporaryPassword']}',
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
              const Spacer(),
              FilledButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Done'),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: Text(isEdit ? 'Edit student' : 'New student')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            _field(name, 'Name'),
            _field(birthday, 'Birthday (YYYY-MM-DD)'),
            _field(cpf, 'CPF (11 digits)', keyboard: TextInputType.number),
            _field(phone, 'Phone'),
            _field(whatsapp, 'WhatsApp (contact)'),
            _field(address, 'Address'),
            _field(trainingLocation, 'Training location'),
            DropdownButtonFormField<String>(
              value: pricingType,
              decoration: const InputDecoration(labelText: 'Pricing type'),
              items: const [
                DropdownMenuItem(value: 'monthly', child: Text('Monthly')),
                DropdownMenuItem(value: 'hourly', child: Text('Hourly')),
                DropdownMenuItem(
                  value: 'hourly_with_reposition',
                  child: Text('Hourly with reposition'),
                ),
              ],
              onChanged: (v) => setState(() => pricingType = v ?? 'monthly'),
            ),
            const SizedBox(height: 12),
            _field(pricingValue, 'Pricing value', keyboard: TextInputType.number),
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
      ),
    );
  }

  Widget _field(
    TextEditingController c,
    String label, {
    TextInputType? keyboard,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        controller: c,
        keyboardType: keyboard,
        decoration: InputDecoration(labelText: label),
        validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
      ),
    );
  }
}

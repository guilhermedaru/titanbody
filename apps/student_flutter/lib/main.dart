import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'api/api_client.dart';
import 'theme/brand.dart';
import 'screens/login_screen.dart';
import 'screens/home_shell.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const StudentApp());
}

class StudentApp extends StatelessWidget {
  const StudentApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => SessionController()..bootstrap(),
      child: MaterialApp(
        title: 'Titanbody Student',
        theme: TitanBrand.theme(),
        home: const RootGate(),
      ),
    );
  }
}

class SessionController extends ChangeNotifier {
  final api = ApiClient();
  bool ready = false;
  Map<String, dynamic> modules = {'basic': true, 'gain_control': false};

  Future<void> bootstrap() async {
    await api.restore();
    if (api.isLoggedIn) {
      await refreshEntitlements();
    }
    ready = true;
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    await api.login(email, password);
    await refreshEntitlements();
    notifyListeners();
  }

  Future<void> refreshEntitlements() async {
    final data = await api.get('/entitlements/me') as Map<String, dynamic>;
    modules = Map<String, dynamic>.from(data['modules'] as Map);
  }

  Future<void> logout() async {
    await api.logout();
    modules = {'basic': true, 'gain_control': false};
    notifyListeners();
  }
}

class RootGate extends StatelessWidget {
  const RootGate({super.key});

  @override
  Widget build(BuildContext context) {
    final session = context.watch<SessionController>();
    if (!session.ready) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (!session.api.isLoggedIn) {
      return const LoginScreen();
    }
    return const HomeShell();
  }
}

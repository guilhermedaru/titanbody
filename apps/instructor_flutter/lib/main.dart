import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'api/api_client.dart';
import 'theme/brand.dart';
import 'screens/login_screen.dart';
import 'screens/home_shell.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Keep the desktop window alive on async API errors.
  FlutterError.onError = (details) {
    FlutterError.presentError(details);
  };
  runApp(const InstructorApp());
}

class InstructorApp extends StatelessWidget {
  const InstructorApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => SessionController()..bootstrap(),
      child: MaterialApp(
        title: 'Titanbody Instructor',
        theme: TitanBrand.theme(),
        home: const RootGate(),
      ),
    );
  }
}

class SessionController extends ChangeNotifier {
  final api = ApiClient();
  bool ready = false;

  Future<void> bootstrap() async {
    await api.restore();
    ready = true;
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    await api.login(email, password);
    notifyListeners();
  }

  Future<void> logout() async {
    await api.logout();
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

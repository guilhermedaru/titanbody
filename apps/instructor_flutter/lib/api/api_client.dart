import 'dart:convert';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiClient {
  ApiClient({this.baseUrl = const String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://127.0.0.1:3001',
  )});

  final String baseUrl;
  String? _token;
  Map<String, dynamic>? user;

  Future<void> restore() async {
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('token');
    final raw = prefs.getString('user');
    if (raw != null) user = jsonDecode(raw) as Map<String, dynamic>;
  }

  Future<void> login(String email, String password) async {
    final res = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );
    if (res.statusCode >= 400) {
      throw Exception(res.body);
    }
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    _token = data['accessToken'] as String;
    user = data['user'] as Map<String, dynamic>;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('token', _token!);
    await prefs.setString('user', jsonEncode(user));
  }

  Future<void> logout() async {
    _token = null;
    user = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('token');
    await prefs.remove('user');
  }

  bool get isLoggedIn => _token != null;

  String? mediaUrl(String? gifUrl) {
    if (gifUrl == null || gifUrl.isEmpty) return null;
    if (gifUrl.startsWith('http://') || gifUrl.startsWith('https://')) {
      return gifUrl;
    }
    return '$baseUrl${gifUrl.startsWith('/') ? gifUrl : '/$gifUrl'}';
  }

  Future<dynamic> get(String path) async {
    final res = await http.get(
      Uri.parse('$baseUrl$path'),
      headers: _headers(),
    );
    return _decode(res);
  }

  Future<dynamic> post(String path, Map<String, dynamic> body) async {
    final res = await http.post(
      Uri.parse('$baseUrl$path'),
      headers: _headers(),
      body: jsonEncode(body),
    );
    return _decode(res);
  }

  Future<dynamic> patch(String path, Map<String, dynamic> body) async {
    final res = await http.patch(
      Uri.parse('$baseUrl$path'),
      headers: _headers(),
      body: jsonEncode(body),
    );
    return _decode(res);
  }

  Future<dynamic> delete(String path) async {
    final res = await http.delete(
      Uri.parse('$baseUrl$path'),
      headers: _headers(),
    );
    return _decode(res);
  }

  Future<dynamic> uploadMedia(
    String exerciseId,
    Uint8List bytes,
    String filename,
  ) async {
    final req = http.MultipartRequest(
      'POST',
      Uri.parse('$baseUrl/exercises/$exerciseId/media'),
    );
    if (_token != null) {
      req.headers['Authorization'] = 'Bearer $_token';
    }
    req.files.add(
      http.MultipartFile.fromBytes('file', bytes, filename: filename),
    );
    final streamed = await req.send();
    final res = await http.Response.fromStream(streamed);
    return _decode(res);
  }

  Map<String, String> _headers() => {
        'Content-Type': 'application/json',
        if (_token != null) 'Authorization': 'Bearer $_token',
      };

  dynamic _decode(http.Response res) {
    if (res.statusCode >= 400) {
      throw Exception(res.body);
    }
    if (res.body.isEmpty) return null;
    return jsonDecode(res.body);
  }
}

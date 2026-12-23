import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';
import '../api/api_client.dart';

bool isVideoMedia(String? gifUrl) {
  if (gifUrl == null) return false;
  final lower = gifUrl.toLowerCase();
  return lower.contains('.mp4') || lower.contains('.webm');
}

class ExerciseMediaView extends StatelessWidget {
  const ExerciseMediaView({
    super.key,
    required this.api,
    required this.gifUrl,
    this.height = 220,
  });

  final ApiClient api;
  final String? gifUrl;
  final double height;

  @override
  Widget build(BuildContext context) {
    final src = api.mediaUrl(gifUrl);
    if (src == null) {
      return Text(
        'No execution GIF or video yet.',
        style: TextStyle(color: Theme.of(context).hintColor),
      );
    }
    if (isVideoMedia(gifUrl)) {
      return _ExerciseVideo(url: src, height: height);
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(8),
      child: Image.network(
        src,
        height: height,
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => const Text('Could not load execution media'),
      ),
    );
  }
}

class _ExerciseVideo extends StatefulWidget {
  const _ExerciseVideo({required this.url, required this.height});
  final String url;
  final double height;

  @override
  State<_ExerciseVideo> createState() => _ExerciseVideoState();
}

class _ExerciseVideoState extends State<_ExerciseVideo> {
  late final VideoPlayerController controller;
  bool ready = false;
  String? error;

  @override
  void initState() {
    super.initState();
    controller = VideoPlayerController.networkUrl(Uri.parse(widget.url))
      ..initialize().then((_) {
        if (mounted) setState(() => ready = true);
      }).catchError((e) {
        if (mounted) setState(() => error = e.toString());
      });
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (error != null) {
      return Text('Could not load video: $error');
    }
    if (!ready) {
      return SizedBox(
        height: widget.height,
        child: const Center(child: CircularProgressIndicator()),
      );
    }
    return Column(
      children: [
        SizedBox(
          height: widget.height,
          child: AspectRatio(
            aspectRatio: controller.value.aspectRatio == 0
                ? 16 / 9
                : controller.value.aspectRatio,
            child: VideoPlayer(controller),
          ),
        ),
        TextButton.icon(
          onPressed: () {
            setState(() {
              controller.value.isPlaying ? controller.pause() : controller.play();
            });
          },
          icon: Icon(
            controller.value.isPlaying ? Icons.pause : Icons.play_arrow,
          ),
          label: Text(controller.value.isPlaying ? 'Pause' : 'Play'),
        ),
      ],
    );
  }
}

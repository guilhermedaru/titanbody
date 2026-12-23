'use client';

import { isVideoMedia, mediaUrl } from '@/lib/api';

export function ExerciseMedia({
  gifUrl,
  alt,
  compact = false,
}: {
  gifUrl?: string | null;
  alt: string;
  compact?: boolean;
}) {
  const src = mediaUrl(gifUrl);
  if (!src) {
    return compact ? null : (
      <p className="muted">No execution GIF or video yet.</p>
    );
  }
  const className = compact ? 'exercise-media compact' : 'exercise-media';
  if (isVideoMedia(gifUrl)) {
    return (
      <video className={className} src={src} controls playsInline preload="metadata">
        Execution video
      </video>
    );
  }
  return <img className={className} src={src} alt={alt} />;
}

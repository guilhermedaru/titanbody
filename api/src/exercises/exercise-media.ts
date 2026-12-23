import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'fs';
import { extname, join, resolve, sep } from 'path';

export const GIF_MAX_BYTES = 8 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 20 * 1024 * 1024;
export const UPLOAD_MAX_BYTES = VIDEO_MAX_BYTES;

export const ALLOWED_MEDIA_MIME = new Set([
  'image/gif',
  'video/mp4',
  'video/webm',
]);

export type DetectedMedia = {
  mime: 'image/gif' | 'video/mp4' | 'video/webm';
  ext: '.gif' | '.mp4' | '.webm';
};

export function uploadsRoot(): string {
  return resolve(process.env.UPLOADS_DIR ?? join(process.cwd(), 'uploads'));
}

export function exercisesUploadDir(): string {
  return join(uploadsRoot(), 'exercises');
}

export function seedMediaDir(): string {
  return join(uploadsRoot(), 'seed');
}

export function ensureUploadDirs() {
  for (const dir of [uploadsRoot(), exercisesUploadDir(), seedMediaDir()]) {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  }
}

export function detectMedia(buffer: Buffer): DetectedMedia | null {
  if (buffer.length < 12) return null;
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return { mime: 'image/gif', ext: '.gif' };
  }
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { mime: 'video/webm', ext: '.webm' };
  }
  const box = buffer.subarray(4, 8).toString('ascii');
  if (box === 'ftyp') {
    return { mime: 'video/mp4', ext: '.mp4' };
  }
  return null;
}

export function assertAllowedMedia(
  buffer: Buffer,
  declaredMime?: string,
): DetectedMedia {
  const detected = detectMedia(buffer);
  if (!detected) {
    throw new BadRequestException(
      'File must be a GIF, MP4, or WebM of the exercise execution',
    );
  }
  if (declaredMime && !ALLOWED_MEDIA_MIME.has(declaredMime) && declaredMime !== 'application/octet-stream') {
    throw new BadRequestException(
      'Unsupported media type. Use GIF (preferred), MP4, or WebM',
    );
  }
  const max = detected.mime === 'image/gif' ? GIF_MAX_BYTES : VIDEO_MAX_BYTES;
  if (buffer.length > max) {
    throw new BadRequestException(
      detected.mime === 'image/gif'
        ? 'GIF must be 8 MB or smaller'
        : 'Video must be 20 MB or smaller',
    );
  }
  return detected;
}

export function publicMediaPath(filename: string): string {
  return `/uploads/exercises/${filename}`;
}

export function isLocalUploadUrl(gifUrl: string | null | undefined): boolean {
  return Boolean(gifUrl?.startsWith('/uploads/exercises/'));
}

export function isAllowedGifUrl(value: string): boolean {
  if (value.startsWith('/uploads/')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function saveExerciseMedia(buffer: Buffer, ext: string): string {
  ensureUploadDirs();
  const filename = `${randomUUID()}${ext}`;
  const dest = join(exercisesUploadDir(), filename);
  writeFileSync(dest, buffer);
  return publicMediaPath(filename);
}

export function deleteLocalMedia(gifUrl: string | null | undefined) {
  if (!isLocalUploadUrl(gifUrl) || !gifUrl) return;
  const filename = gifUrl.slice('/uploads/exercises/'.length);
  if (!filename || filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return;
  }
  const full = resolve(exercisesUploadDir(), filename);
  const root = resolve(exercisesUploadDir()) + sep;
  if (!full.startsWith(root) && full !== resolve(exercisesUploadDir())) return;
  if (existsSync(full)) {
    try {
      unlinkSync(full);
    } catch {
      // Best-effort cleanup; the DB field is the source of truth.
    }
  }
}

export function mimeFromUrl(gifUrl: string | null | undefined): string | null {
  if (!gifUrl) return null;
  const ext = extname(gifUrl.split('?')[0] ?? '').toLowerCase();
  if (ext === '.gif') return 'image/gif';
  if (ext === '.mp4') return 'video/mp4';
  if (ext === '.webm') return 'video/webm';
  return null;
}

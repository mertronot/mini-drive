import path from 'path';

export const MAX_FILE_SIZE = process.env.MAX_FILE_SIZE
  ? parseInt(process.env.MAX_FILE_SIZE, 10)
  : 10 * 1024 * 1024; // 10 MB on localhost
export const MAX_USER_QUOTA = process.env.MAX_USER_QUOTA
  ? parseInt(process.env.MAX_USER_QUOTA, 10)
  : 50 * 1024 * 1024; // 50 MB total quota

export const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.mp4'];

export interface DetectedType {
  mime: string;
  ext: string;
}

/**
 * Validates file buffer by checking true magic bytes header.
 * Disallows renamed fake extensions (e.g. .exe renamed to .jpg).
 */
export function detectMimeTypeFromMagicBytes(buffer: Buffer): DetectedType | null {
  if (!buffer || buffer.length < 8) return null;

  // 1. JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }

  // 2. PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }

  // 3. WEBP: RIFF .... WEBP
  // 'RIFF' = 0x52 0x49 0x46 0x46, at offset 8: 'WEBP' = 0x57 0x45 0x42 0x50
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }

  // 4. PDF: %PDF (0x25 0x50 0x44 0x46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { mime: 'application/pdf', ext: '.pdf' };
  }

  // 5. MP4: ....ftyp (0x66 0x74 0x79 0x70 at offset 4)
  if (
    buffer.length >= 12 &&
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    return { mime: 'video/mp4', ext: '.mp4' };
  }

  return null;
}

/**
 * Sanitizes file or folder name:
 * Removes ../, ..\, path separators, control characters and limits length.
 */
export function sanitizeName(rawName: string): string {
  if (!rawName) return '';

  // Get basename to strip directories
  let clean = path.basename(rawName.trim());

  // Replace invalid filesystem characters and path traversal
  clean = clean.replace(/[/\\?%*:|"<>~`\x00-\x1F]/g, '_');
  clean = clean.replace(/\.{2,}/g, '.');

  // Limit length
  if (clean.length > 100) {
    const ext = path.extname(clean);
    const base = path.basename(clean, ext);
    clean = base.substring(0, 95) + ext;
  }

  return clean;
}

/**
 * Checks if a given extension matches the detected mime type
 */
export function isExtensionCompatible(ext: string, detectedMime: string): boolean {
  const lowerExt = ext.toLowerCase();
  if (detectedMime === 'image/jpeg') {
    return lowerExt === '.jpg' || lowerExt === '.jpeg';
  }
  if (detectedMime === 'image/png') {
    return lowerExt === '.png';
  }
  if (detectedMime === 'image/webp') {
    return lowerExt === '.webp';
  }
  if (detectedMime === 'application/pdf') {
    return lowerExt === '.pdf';
  }
  if (detectedMime === 'video/mp4') {
    return lowerExt === '.mp4' || lowerExt === '.m4v';
  }
  return false;
}

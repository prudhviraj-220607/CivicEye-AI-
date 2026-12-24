export type IssueCategoryId =
  | 'potholes'
  | 'garbage'
  | 'streetlights'
  | 'water_leakage'
  | 'drainage'
  | 'other';

export type SeverityLevel = 'Low' | 'Medium' | 'High';

export interface ValidatedAIResponse {
  detectedIssue: string;
  category: IssueCategoryId;
  severity: SeverityLevel;
  confidence?: number;
  explanation: string;
  disclaimer: string;
  analyzedAt: string;
  model: string;
}

export const ALLOWED_CATEGORIES: readonly IssueCategoryId[] = [
  'potholes',
  'garbage',
  'streetlights',
  'water_leakage',
  'drainage',
  'other',
] as const;

export const ALLOWED_SEVERITIES: readonly SeverityLevel[] = ['Low', 'Medium', 'High'] as const;

export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const AI_DISCLAIMER =
  'AI output is an automated estimate based on the uploaded photograph and is not an official engineering or safety assessment.';

export function isAllowedMimeType(value: unknown): value is AllowedMimeType {
  return typeof value === 'string' && ALLOWED_MIME_TYPES.includes(value as AllowedMimeType);
}

export function isAllowedCategory(value: unknown): value is IssueCategoryId {
  return typeof value === 'string' && ALLOWED_CATEGORIES.includes(value as IssueCategoryId);
}

export function isAllowedSeverity(value: unknown): value is SeverityLevel {
  return typeof value === 'string' && ALLOWED_SEVERITIES.includes(value as SeverityLevel);
}

/**
 * Verifies actual image file signature (magic bytes) to prevent MIME spoofing.
 */
export function hasValidImageMagicBytes(buffer: Buffer, mimeType: AllowedMimeType): boolean {
  if (buffer.length < 12) return false;

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    const riff = buffer.subarray(0, 4).toString('ascii');
    const webp = buffer.subarray(8, 12).toString('ascii');
    return riff === 'RIFF' && webp === 'WEBP';
  }
  return false;
}

export function decodeAndValidateImageBase64(
  imageBase64: unknown,
  mimeType: unknown
): { buffer: Buffer; mimeType: AllowedMimeType } {
  if (!isAllowedMimeType(mimeType)) {
    throw new Error('Unsupported image MIME type. Only JPEG, PNG, and WebP are accepted.');
  }
  if (typeof imageBase64 !== 'string' || imageBase64.trim().length === 0) {
    throw new Error('Image data is required.');
  }

  // Strip optional data URL prefix if accidentally provided
  const cleaned = imageBase64.includes(',')
    ? imageBase64.slice(imageBase64.indexOf(',') + 1).trim()
    : imageBase64.trim();

  // Quick length guard before decoding (~1.37x base64 expansion)
  const maxBase64Chars = Math.ceil((MAX_IMAGE_SIZE_BYTES * 4) / 3) + 128;
  if (cleaned.length > maxBase64Chars) {
    throw new Error('Image exceeds the maximum allowed size of 5 MB.');
  }

  if (!/^[A-Za-z0-9+/=\s]+$/.test(cleaned)) {
    throw new Error('Image payload is not valid base64 data.');
  }

  const buffer = Buffer.from(cleaned, 'base64');
  if (buffer.length === 0) {
    throw new Error('Decoded image is empty.');
  }
  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image exceeds the maximum allowed size of 5 MB.');
  }
  if (!hasValidImageMagicBytes(buffer, mimeType)) {
    throw new Error('Uploaded file content does not match the declared image format.');
  }

  return { buffer, mimeType };
}

/**
 * Extracts and validates a JSON object returned by Gemini without trusting arbitrary fields.
 */
export function parseGeminiAnalysisJson(
  rawText: string,
  model: string,
  analyzedAt = new Date().toISOString()
): ValidatedAIResponse {
  const trimmed = rawText.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const startIdx = withoutFence.indexOf('{');
  const endIdx = withoutFence.lastIndexOf('}');
  if (startIdx === -1 || endIdx <= startIdx) {
    throw new Error('AI response did not contain a valid JSON object.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(withoutFence.slice(startIdx, endIdx + 1)) as Record<string, unknown>;
  } catch {
    throw new Error('AI response JSON could not be parsed.');
  }

  const detectedIssue =
    typeof parsed.detectedIssue === 'string' && parsed.detectedIssue.trim().length > 0
      ? parsed.detectedIssue.trim().slice(0, 140)
      : '';
  const explanation =
    typeof parsed.explanation === 'string' && parsed.explanation.trim().length > 0
      ? parsed.explanation.trim().slice(0, 600)
      : '';

  if (!detectedIssue || !explanation) {
    throw new Error('AI response is missing required classification details.');
  }

  const category: IssueCategoryId = isAllowedCategory(parsed.category) ? parsed.category : 'other';
  const severity: SeverityLevel = isAllowedSeverity(parsed.severity) ? parsed.severity : 'Medium';

  let confidence: number | undefined;
  if (typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)) {
    confidence = Math.max(0, Math.min(1, Number(parsed.confidence.toFixed(2))));
  }

  return {
    detectedIssue,
    category,
    severity,
    confidence,
    explanation,
    disclaimer: AI_DISCLAIMER,
    analyzedAt,
    model,
  };
}

export function isValidCoordinatePair(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

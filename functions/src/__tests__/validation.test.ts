import { describe, expect, it } from 'vitest';
import {
  decodeAndValidateImageBase64,
  hasValidImageMagicBytes,
  isValidCoordinatePair,
  parseGeminiAnalysisJson,
} from '../validation';

describe('Cloud Functions validation & Gemini parsing', () => {
  it('verifies magic bytes for JPEG, PNG, and WebP buffers', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const webp = Buffer.from('RIFF\x24\x00\x00\x00WEBP', 'binary');
    const fake = Buffer.from('NOT_AN_IMAGE_PAYLOAD');

    expect(hasValidImageMagicBytes(jpeg, 'image/jpeg')).toBe(true);
    expect(hasValidImageMagicBytes(png, 'image/png')).toBe(true);
    expect(hasValidImageMagicBytes(webp, 'image/webp')).toBe(true);
    expect(hasValidImageMagicBytes(fake, 'image/jpeg')).toBe(false);
    expect(hasValidImageMagicBytes(png, 'image/jpeg')).toBe(false);
  });

  it('decodes valid image payloads and rejects unsupported MIME types', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const decoded = decodeAndValidateImageBase64(png.toString('base64'), 'image/png');
    expect(decoded.mimeType).toBe('image/png');
    expect(decoded.buffer.length).toBe(png.length);

    expect(() => decodeAndValidateImageBase64(png.toString('base64'), 'image/svg+xml')).toThrow();
    expect(() => decodeAndValidateImageBase64(Buffer.from('fake-data-12345').toString('base64'), 'image/jpeg')).toThrow();
  });

  it('parses and clamps structured Gemini JSON safely', () => {
    const raw = `\`\`\`json
    {
      "detectedIssue": "Deep asphalt pothole",
      "category": "potholes",
      "severity": "High",
      "confidence": 1.4,
      "explanation": "A wide pothole appears in the lane creating hazard for two-wheelers."
    }
    \`\`\``;
    const result = parseGeminiAnalysisJson(raw, 'gemini-2.5-flash', '2026-12-24T12:00:00.000Z');
    expect(result.category).toBe('potholes');
    expect(result.severity).toBe('High');
    expect(result.confidence).toBe(1);
    expect(result.disclaimer).toMatch(/not an official/i);
  });

  it('falls back safely on unknown enum labels and rejects malformed JSON', () => {
    const raw = JSON.stringify({
      detectedIssue: 'Fallen sign',
      category: 'unknown_type',
      severity: 'extreme',
      explanation: 'Metal street sign appears bent near the sidewalk.',
    });
    const result = parseGeminiAnalysisJson(raw, 'gemini-2.5-flash');
    expect(result.category).toBe('other');
    expect(result.severity).toBe('Medium');

    expect(() => parseGeminiAnalysisJson('not json at all', 'gemini-2.5-flash')).toThrow();
  });

  it('validates coordinate pairs strictly', () => {
    expect(isValidCoordinatePair(12.9716, 77.5946)).toBe(true);
    expect(isValidCoordinatePair(95, 77.5946)).toBe(false);
    expect(isValidCoordinatePair(null, 77.5946)).toBe(false);
  });
});

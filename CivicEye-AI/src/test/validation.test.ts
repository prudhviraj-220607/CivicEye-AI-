import { describe, expect, it } from 'vitest';
import {
  formatFileSize,
  generateComplaintId,
  validateAddress,
  validateCoordinates,
  validateDescription,
  validateEmail,
  validateFullName,
  validateImageFile,
  validatePassword,
} from '../lib/validation';
import { COMPLAINT_STATUSES, ISSUE_CATEGORIES, MAX_IMAGE_SIZE_BYTES } from '../lib/constants';

describe('CivicEye AI validation helpers', () => {
  it('validates email addresses correctly', () => {
    expect(validateEmail('citizen@example.com').valid).toBe(true);
    expect(validateEmail('invalid-email').valid).toBe(false);
    expect(validateEmail('').valid).toBe(false);
  });

  it('enforces strong citizen passwords', () => {
    expect(validatePassword('CitySafe2026').valid).toBe(true);
    expect(validatePassword('short1').valid).toBe(false);
    expect(validatePassword('onlyletters').valid).toBe(false);
  });

  it('validates full name bounds', () => {
    expect(validateFullName('Asha Rao').valid).toBe(true);
    expect(validateFullName('A').valid).toBe(false);
  });

  it('validates image file type and size limits', () => {
    const validFile = new File(['abc'], 'road.jpg', { type: 'image/jpeg' });
    expect(validateImageFile(validFile).valid).toBe(true);

    const wrongType = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateImageFile(wrongType).valid).toBe(false);

    const bigBytes = new Uint8Array(MAX_IMAGE_SIZE_BYTES + 1);
    const oversized = new File([bigBytes], 'big.png', { type: 'image/png' });
    expect(validateImageFile(oversized).valid).toBe(false);

    expect(validateImageFile(null).valid).toBe(false);
  });

  it('validates complaint description and address', () => {
    expect(validateDescription('Too short').valid).toBe(false);
    expect(
      validateDescription('Deep pothole near bus stop posing hazard to two-wheelers.').valid
    ).toBe(true);
    expect(validateAddress('MG Rd').valid).toBe(true);
    expect(validateAddress('Hi').valid).toBe(false);
  });

  it('validates optional GPS coordinates', () => {
    expect(validateCoordinates(null, null).valid).toBe(true);
    expect(validateCoordinates(12.9716, 77.5946).valid).toBe(true);
    expect(validateCoordinates(95, 77.5946).valid).toBe(false);
    expect(validateCoordinates(12.97, null).valid).toBe(false);
  });

  it('formats file sizes and generates structured complaint IDs', () => {
    expect(formatFileSize(500)).toBe('500 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    const id = generateComplaintId();
    expect(id).toMatch(/^CEV-\d{8}-[A-Z2-9]{6}$/);
  });

  it('includes all required categories and complaint statuses', () => {
    expect(ISSUE_CATEGORIES).toHaveLength(6);
    expect(COMPLAINT_STATUSES).toEqual([
      'Submitted',
      'Under Review',
      'Assigned',
      'In Progress',
      'Resolved',
      'Rejected',
    ]);
  });
});

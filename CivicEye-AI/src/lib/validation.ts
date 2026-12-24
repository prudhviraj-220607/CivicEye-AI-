import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from './constants';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim();
  if (!trimmed) {
    return { valid: false, error: 'Email address is required.' };
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return { valid: false, error: 'Enter a valid email address.' };
  }
  return { valid: true };
}

export function validatePassword(password: string): ValidationResult {
  if (!password) {
    return { valid: false, error: 'Password is required.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return { valid: false, error: 'Password must include both letters and numbers.' };
  }
  return { valid: true };
}

export function validateFullName(name: string): ValidationResult {
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { valid: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  if (trimmed.length > 80) {
    return { valid: false, error: 'Name must be 80 characters or fewer.' };
  }
  return { valid: true };
}

export function validateImageFile(file: File | null): ValidationResult {
  if (!file) {
    return { valid: false, error: 'Please upload or capture a photograph of the issue.' };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return {
      valid: false,
      error: 'Unsupported image format. Please upload a JPEG, PNG, or WebP photograph.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'The selected image file appears to be empty.' };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `Image is too large (${sizeMb} MB). Maximum allowed size is 5 MB.`,
    };
  }
  return { valid: true };
}

export function validateDescription(description: string): ValidationResult {
  const trimmed = description.trim();
  if (trimmed.length < 15) {
    return {
      valid: false,
      error: 'Please provide a brief description (at least 15 characters).',
    };
  }
  if (trimmed.length > 1000) {
    return {
      valid: false,
      error: 'Description must be 1,000 characters or fewer.',
    };
  }
  return { valid: true };
}

export function validateAddress(address: string): ValidationResult {
  const trimmed = address.trim();
  if (trimmed.length < 5) {
    return {
      valid: false,
      error: 'Please enter a street address, landmark, or location name.',
    };
  }
  if (trimmed.length > 240) {
    return {
      valid: false,
      error: 'Address must be 240 characters or fewer.',
    };
  }
  return { valid: true };
}

export function validateCoordinates(lat: number | null, lng: number | null): ValidationResult {
  if (lat === null && lng === null) {
    return { valid: true };
  }
  if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) {
    return { valid: false, error: 'Both latitude and longitude must be valid numbers.' };
  }
  if (lat < -90 || lat > 90) {
    return { valid: false, error: 'Latitude must be between -90 and 90.' };
  }
  if (lng < -180 || lng > 180) {
    return { valid: false, error: 'Longitude must be between -180 and 180.' };
  }
  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Generates a readable, collision-resistant complaint identifier (e.g., CEV-20261224-A7K2Q).
 */
export function generateComplaintId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return `CEV-${y}${m}${d}-${suffix}`;
}

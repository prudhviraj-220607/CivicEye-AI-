import type { ComplaintStatus, IssueCategoryId, SeverityLevel } from '../types';

export const APP_NAME = 'CivicEye AI';
export const APP_TAGLINE = 'Smart Civic Issue Detection and Reporting System';
export const TEAM_NAME = 'UrbanVision';
export const APP_MISSION = 'See the Problem. Report the Problem. Improve the City.';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export interface IssueCategoryMeta {
  id: IssueCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  defaultDepartment: string;
}

export const ISSUE_CATEGORIES: IssueCategoryMeta[] = [
  {
    id: 'potholes',
    label: 'Potholes and damaged roads',
    shortLabel: 'Roads & Potholes',
    description: 'Deep potholes, cracked asphalt, broken speed breakers, and hazardous road surfaces.',
    color: '#DC2626',
    defaultDepartment: 'Roads & Infrastructure Department',
  },
  {
    id: 'garbage',
    label: 'Garbage overflow',
    shortLabel: 'Garbage Overflow',
    description: 'Overflowing public bins, illegal waste dumping, and uncollected street refuse.',
    color: '#D97706',
    defaultDepartment: 'Solid Waste Management',
  },
  {
    id: 'streetlights',
    label: 'Broken streetlights',
    shortLabel: 'Streetlights',
    description: 'Non-functional poles, flickering LED fixtures, exposed wiring, and dark junctions.',
    color: '#EAB308',
    defaultDepartment: 'Electrical & Street Lighting',
  },
  {
    id: 'water_leakage',
    label: 'Water pipeline leakage',
    shortLabel: 'Water Leakage',
    description: 'Burst supply pipes, continuous valve leaks, and wasted potable water on streets.',
    color: '#0284C7',
    defaultDepartment: 'Water Supply & Sewerage Board',
  },
  {
    id: 'drainage',
    label: 'Drainage problems',
    shortLabel: 'Drainage',
    description: 'Blocked storm drains, waterlogging, open manholes, and sewage overflow risks.',
    color: '#7C3AED',
    defaultDepartment: 'Stormwater & Drainage Division',
  },
  {
    id: 'other',
    label: 'Other public infrastructure issues',
    shortLabel: 'Other Issues',
    description: 'Damaged footpaths, fallen signage, broken park benches, or public safety hazards.',
    color: '#475569',
    defaultDepartment: 'Municipal General Maintenance',
  },
];

export const CATEGORY_MAP: Record<IssueCategoryId, IssueCategoryMeta> = ISSUE_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<IssueCategoryId, IssueCategoryMeta>
);

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const SEVERITY_LEVELS: SeverityLevel[] = ['Low', 'Medium', 'High'];

export const DEPARTMENTS: string[] = [
  'Unassigned',
  'Roads & Infrastructure Department',
  'Solid Waste Management',
  'Electrical & Street Lighting',
  'Water Supply & Sewerage Board',
  'Stormwater & Drainage Division',
  'Municipal General Maintenance',
  'Traffic & Public Safety Cell',
];

export const STATUS_COLORS: Record<ComplaintStatus, { bg: string; text: string; border: string }> = {
  Submitted: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  'Under Review': { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' },
  Assigned: { bg: '#F3E8FF', text: '#6D28D9', border: '#DDD6FE' },
  'In Progress': { bg: '#E0F2FE', text: '#0369A1', border: '#BAE6FD' },
  Resolved: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  Rejected: { bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
};

export const SEVERITY_COLORS: Record<SeverityLevel, { bg: string; text: string; border: string }> = {
  Low: { bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  Medium: { bg: '#FFFBEB', text: '#B45309', border: '#FDE68A' },
  High: { bg: '#FEF2F2', text: '#B91C1C', border: '#FECACA' },
};

export const AI_DISCLAIMER =
  'AI output is an automated estimate based on the uploaded photograph and is not an official engineering or safety assessment.';

export const DEFAULT_MAP_CENTER: [number, number] = [20.5937, 78.9629]; // India neutral default
export const DEFAULT_MAP_ZOOM = 5;

export function getCategoryMeta(id: IssueCategoryId): IssueCategoryMeta {
  return CATEGORY_MAP[id] ?? CATEGORY_MAP.other;
}

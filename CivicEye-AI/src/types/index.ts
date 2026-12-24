export type UserRole = 'citizen' | 'admin';

export type IssueCategoryId =
  | 'potholes'
  | 'garbage'
  | 'streetlights'
  | 'water_leakage'
  | 'drainage'
  | 'other';

export type SeverityLevel = 'Low' | 'Medium' | 'High';

export type ComplaintStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  notificationsEnabled?: boolean;
}

export interface AIAnalysisResult {
  detectedIssue: string;
  category: IssueCategoryId;
  severity: SeverityLevel;
  confidence?: number;
  explanation: string;
  disclaimer: string;
  analyzedAt: string;
  model?: string;
}

export interface ComplaintRecord {
  complaintId: string;
  userId: string;
  category: IssueCategoryId;
  description: string;
  imageUrl: string;
  imageStoragePath?: string;
  latitude: number | null;
  longitude: number | null;
  address: string;
  aiClassification: AIAnalysisResult | null;
  severity: SeverityLevel;
  status: ComplaintStatus;
  assignedDepartment: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintUpdate {
  updateId: string;
  complaintId: string;
  ownerUid?: string;
  status: ComplaintStatus;
  remarks: string;
  updatedBy: string;
  updatedByRole?: UserRole;
  updatedAt: string;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  complaintId: string;
  type: 'submitted' | 'status_changed' | 'resolved';
  title: string;
  body: string;
  status: ComplaintStatus | string;
  read: boolean;
  createdAt: string;
}

/**
 * Public, privacy-preserving map projection.
 * Contains NO citizen name, email, phone, or userId.
 */
export interface PublicIssuePin {
  complaintId: string;
  category: IssueCategoryId;
  severity: SeverityLevel;
  status: ComplaintStatus;
  latitude: number;
  longitude: number;
  address: string;
  assignedDepartment?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewComplaintInput {
  category: IssueCategoryId;
  description: string;
  imageFile: File;
  latitude: number | null;
  longitude: number | null;
  address: string;
  severity: SeverityLevel;
  aiClassification: AIAnalysisResult | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

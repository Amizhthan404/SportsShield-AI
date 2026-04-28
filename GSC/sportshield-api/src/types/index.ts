import { Timestamp } from 'firebase-admin/firestore';

// ─── Organization ───────────────────────────────────────────────────────────

export interface Organization {
  id: string;
  name: string;
  email: string;
  plan: 'starter' | 'pro' | 'enterprise';
  monthlyAssetQuota: number;
  assetsUsed: number;
  billingCustomerId?: string;
  billingStatus: 'active' | 'past_due' | 'cancelled';
  createdAt: Timestamp;
  updatedAt: Timestamp;
  settings: {
    webhookUrl?: string;
    crawlFrequency: '6h' | '12h' | '24h';
    emailNotifications: boolean;
    autoFileDMCA: boolean;
  };
  members: string[];
}

// ─── User ────────────────────────────────────────────────────────────────────

export type UserRole = 'owner' | 'admin' | 'analyst' | 'viewer';

export interface User {
  id: string;
  orgId: string;
  email: string;
  displayName: string;
  role: UserRole;
  permissions: string[];
  lastLoginAt?: Timestamp;
  createdAt: Timestamp;
  isActive: boolean;
  avatarUrl?: string;
}

// ─── Asset ───────────────────────────────────────────────────────────────────

export type AssetStatus = 'processing' | 'indexed' | 'flagged' | 'dmca_initiated';
export type FileType = 'image' | 'video' | 'audio';

export interface AssetMetadata {
  detectedText?: string;
  detectedLogos?: string[];
  detectedLabels?: string[];
  detectedObjects?: string[];
  geminiAnalysis?: {
    teams?: string[];
    eventType?: string;
    isBroadcastContent: boolean;
    confidenceScore: number;
  };
}

export interface Asset {
  id: string;
  orgId: string;
  uploadedBy: string;
  fileName: string;
  fileType: FileType;
  mimeType: string;
  cloudStoragePath: string;
  publicUrl?: string;
  sha256Hash: string;
  fileSizeBytes: number;
  embedding: number[];
  metadata: AssetMetadata;
  status: AssetStatus;
  uploadedAt: Timestamp;
  lastCrawledAt?: Timestamp;
  threatCount: number;
  tags?: string[];
}

// ─── Threat ──────────────────────────────────────────────────────────────────

export type ThreatPlatform = 'youtube' | 'twitter' | 'tiktok' | 'instagram' | 'web' | 'other';
export type ThreatStatus = 'pending_review' | 'dmca_filed' | 'removed' | 'rejected' | 'escalated';

export interface Threat {
  id: string;
  assetId: string;
  orgId: string;
  detectedUrl: string;
  platform: ThreatPlatform;
  platformContentId?: string;
  thumbnailUrl?: string;
  cosineSimilarity: number;
  matchedFeatures: string[];
  detectedAt: Timestamp;
  reviewedAt?: Timestamp;
  reviewedBy?: string;
  status: ThreatStatus;
  notes?: string;
  dmcaWorkflowId?: string;
}

// ─── DMCA Workflow ───────────────────────────────────────────────────────────

export type DMCAStatus = 'draft' | 'sent' | 'pending_platform_response' | 'resolved' | 'rejected';

export interface AuditLogEntry {
  action: string;
  performedBy: string;
  timestamp: Timestamp;
  notes?: string;
}

export interface DMCAWorkflow {
  id: string;
  threatId: string;
  assetId: string;
  orgId: string;
  platform: string;
  platformContentId?: string;
  infringingUrl: string;
  noticeTemplate: string;
  contactEmail: string;
  senderName: string;
  status: DMCAStatus;
  createdAt: Timestamp;
  sentAt?: Timestamp;
  resolvedAt?: Timestamp;
  platformResponseNotes?: string;
  auditLog: AuditLogEntry[];
}

// ─── Guest User ───────────────────────────────────────────────────────────────

export interface GuestUser {
  id: string;
  orgId: string;
  name: string;
  email: string;
  gdprConsent: boolean;
  gdprConsentTimestamp: Timestamp;
  ipAddress?: string;
  sessionToken: string;
  sessionExpiry: Timestamp;
  createdAt: Timestamp;
  deviceInfo?: {
    userAgent: string;
    platform: string;
  };
}

// ─── API Request/Response types ───────────────────────────────────────────────

export interface PaginationQuery {
  limit?: number;
  offset?: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface AuthenticatedRequest extends Express.Request {
  userId: string;
  orgId: string;
  userRole: UserRole;
}

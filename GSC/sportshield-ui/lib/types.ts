export type AssetStatus = 'processing' | 'indexed' | 'flagged' | 'dmca_initiated';
export type ThreatStatus = 'pending_review' | 'dmca_filed' | 'removed' | 'rejected' | 'escalated';
export type DMCAStatus = 'draft' | 'sent' | 'pending_platform_response' | 'resolved' | 'rejected';
export type ThreatPlatform = 'youtube' | 'twitter' | 'tiktok' | 'instagram' | 'web' | 'other';
export type UserRole = 'owner' | 'admin' | 'analyst' | 'viewer';

export interface Organization {
  id: string;
  name: string;
  email: string;
  plan: 'starter' | 'pro' | 'enterprise';
  monthlyAssetQuota: number;
  assetsUsed: number;
  billingStatus: string;
  settings: {
    webhookUrl?: string;
    crawlFrequency: string;
    emailNotifications: boolean;
    autoFileDMCA: boolean;
  };
}

export interface Asset {
  id: string;
  orgId: string;
  fileName: string;
  fileType: 'image' | 'video' | 'audio';
  mimeType: string;
  sha256Hash: string;
  fileSizeBytes: number;
  embedding: number[];
  metadata: {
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
  };
  status: AssetStatus;
  uploadedAt: any;
  threatCount: number;
  tags?: string[];
}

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
  detectedAt: any;
  status: ThreatStatus;
  notes?: string;
}

export interface DMCAWorkflow {
  id: string;
  threatId: string;
  assetId: string;
  orgId: string;
  platform: string;
  infringingUrl: string;
  noticeTemplate: string;
  contactEmail: string;
  senderName: string;
  status: DMCAStatus;
  createdAt: any;
  sentAt?: any;
  auditLog: Array<{ action: string; performedBy: string; timestamp: any; notes?: string }>;
}

export interface User {
  id: string;
  orgId: string;
  email: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
}

export interface DashboardStats {
  assetsTotal: number;
  assetsIndexed: number;
  threatsPending: number;
  threatsTotal: number;
  dmcaDraft: number;
  dmcaSent: number;
}

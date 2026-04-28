export const CONSTANTS = {
  PLANS: {
    starter: { monthlyAssetQuota: 100, price: 299 },
    pro: { monthlyAssetQuota: 500, price: 999 },
    enterprise: { monthlyAssetQuota: 999999, price: 2999 },
  },
  SIMILARITY_THRESHOLD: 0.92,
  EMBEDDING_DIMENSIONS: 512,
  SESSION_TTL_HOURS: 6,
  RATE_LIMIT: {
    windowMs: 60 * 1000,
    max: 100,
  },
  CRAWL_FREQUENCIES: ['6h', '12h', '24h'] as const,
  PLATFORMS: ['youtube', 'twitter', 'tiktok', 'instagram', 'web', 'other'] as const,
  ASSET_STATUSES: ['processing', 'indexed', 'flagged', 'dmca_initiated'] as const,
  THREAT_STATUSES: ['pending_review', 'dmca_filed', 'removed', 'rejected', 'escalated'] as const,
  DMCA_STATUSES: ['draft', 'sent', 'pending_platform_response', 'resolved', 'rejected'] as const,
};

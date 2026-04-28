import * as admin from 'firebase-admin';
import * as path from 'path';

// Initialize Firebase Admin
const serviceAccountPath = path.resolve(__dirname, '../../sportshield-ai-a7b33-firebase-adminsdk-fbsvc-3ee486c5c3.json');
admin.initializeApp({
  credential: admin.credential.cert(require(serviceAccountPath)),
  databaseURL: "https://sportshield-ai-a7b33.firebaseio.com"
});

const db = admin.firestore();

async function seed() {
  console.log('🌱 Seeding database for demo...');

  // 1. Organization
  await db.collection('organizations').doc('o1').set({
    name: 'SportShield Demo Org',
    monthlyAssetQuota: 500,
    assetsUsed: 4,
    plan: 'pro',
    billingStatus: 'active',
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });

  // 2. Users (Team)
  const users = [
    { id: 'u1', orgId: 'o1', email: 'owner@sportshield.ai', displayName: 'Alex Rodriguez', role: 'owner', isActive: true, createdAt: new Date(Date.now() - 86400000 * 30) },
    { id: 'u2', orgId: 'o1', email: 'legal@sportshield.ai', displayName: 'Sarah Chen', role: 'admin', isActive: true, createdAt: new Date(Date.now() - 86400000 * 15) },
    { id: 'u3', orgId: 'o1', email: 'analyst@sportshield.ai', displayName: 'Marcus Johnson', role: 'analyst', isActive: true, createdAt: new Date(Date.now() - 86400000 * 5) }
  ];
  for (const u of users) await db.collection('users').doc(u.id).set(u);

  // 3. Assets
  const assets = [
    { id: 'a1', orgId: 'o1', fileName: 'champions-league-final.jpg', fileType: 'image', mimeType: 'image/jpeg', sha256Hash: 'a8b7c6d5e4f3g2h1', fileSizeBytes: 2400000, embedding: [], metadata: { detectedLogos: ['UEFA', 'Adidas'], detectedLabels: ['Soccer', 'Stadium', 'Crowd'], geminiAnalysis: { teams: ['Man City', 'Inter Milan'], eventType: 'match_highlight', isBroadcastContent: true, confidenceScore: 0.97 } }, status: 'flagged', uploadedAt: new Date(Date.now() - 86400000 * 2), threatCount: 3 },
    { id: 'a2', orgId: 'o1', fileName: 'training-session-2026.mp4', fileType: 'video', mimeType: 'video/mp4', sha256Hash: 'z9y8x7w6v5u4t3s2', fileSizeBytes: 145000000, embedding: [], metadata: { detectedLogos: ['Nike'], detectedLabels: ['Training', 'Athletes', 'Field'] }, status: 'indexed', uploadedAt: new Date(Date.now() - 86400000 * 5), threatCount: 0 },
    { id: 'a3', orgId: 'o1', fileName: 'press-conference-q1.jpg', fileType: 'image', mimeType: 'image/jpeg', sha256Hash: 'q1w2e3r4t5y6u7i8', fileSizeBytes: 890000, embedding: [], metadata: { detectedLabels: ['Press Conference', 'Microphone'] }, status: 'indexed', uploadedAt: new Date(Date.now() - 86400000 * 10), threatCount: 0 },
    { id: 'a4', orgId: 'o1', fileName: 'match-highlights-derby.mp4', fileType: 'video', mimeType: 'video/mp4', sha256Hash: 'p0o9i8u7y6t5r4e3', fileSizeBytes: 230000000, embedding: [], metadata: { detectedLogos: ['Premier League'], geminiAnalysis: { teams: ['Arsenal', 'Chelsea'], eventType: 'broadcast_segment', isBroadcastContent: true, confidenceScore: 0.99 } }, status: 'dmca_initiated', uploadedAt: new Date(Date.now() - 86400000 * 15), threatCount: 5 }
  ];
  for (const a of assets) await db.collection('assets').doc(a.id).set(a);

  // 4. Threats
  const threats = [
    { id: 't1', assetId: 'a1', assetName: 'champions-league-final.jpg', orgId: 'o1', detectedUrl: 'https://www.youtube.com/watch?v=Xk9QpQ3mNzY', platform: 'youtube', platformContentId: 'Xk9QpQ3mNzY', cosineSimilarity: 0.97, matchedFeatures: ['UEFA', 'Champions League'], detectedAt: new Date(Date.now() - 720000), status: 'pending_review' },
    { id: 't2', assetId: 'a4', assetName: 'match-highlights-derby.mp4', orgId: 'o1', detectedUrl: 'https://x.com/i/status/1782934561823409234', platform: 'twitter', cosineSimilarity: 0.94, matchedFeatures: ['Nike', 'Premier League'], detectedAt: new Date(Date.now() - 3900000), status: 'dmca_filed' },
    { id: 't3', assetId: 'a1', assetName: 'champions-league-final.jpg', orgId: 'o1', detectedUrl: 'https://www.tiktok.com/@sportsleaks.tv/video/7391823046192', platform: 'tiktok', cosineSimilarity: 0.93, matchedFeatures: ['FC Barcelona', 'Broadcast'], detectedAt: new Date(Date.now() - 7560000), status: 'removed' },
    { id: 't4', assetId: 'a3', assetName: 'press-conference-q1.jpg', orgId: 'o1', detectedUrl: 'https://www.instagram.com/p/C9dXq72N8aMpLz/', platform: 'instagram', cosineSimilarity: 0.95, matchedFeatures: ['Stadium', 'Official Broadcast'], detectedAt: new Date(Date.now() - 18900000), status: 'pending_review' },
    { id: 't5', assetId: 'a4', assetName: 'match-highlights-derby.mp4', orgId: 'o1', detectedUrl: 'https://www.youtube.com/watch?v=bR2mP7kQnXv', platform: 'youtube', platformContentId: 'bR2mP7kQnXv', cosineSimilarity: 0.96, matchedFeatures: ['Arsenal', 'Chelsea', 'Premier League'], detectedAt: new Date(Date.now() - 90000000), status: 'dmca_filed' }
  ];
  for (const t of threats) await db.collection('threats').doc(t.id).set(t);

  // 5. DMCA Workflows
  const dmcas = [
    {
      id: 'dmca1', threatId: 't2', assetId: 'a4', orgId: 'o1', platform: 'youtube',
      infringingUrl: 'https://youtube.com/watch?v=champions123', noticeTemplate: `DIGITAL MILLENNIUM COPYRIGHT ACT (DMCA) TAKEDOWN NOTICE\n\nDate: 2026-04-27\nTo: YOUTUBE Copyright / DMCA Team\nFrom: SportShield Demo Org (legal@sportshield.ai)\n\nIDENTIFICATION OF COPYRIGHTED WORK:\nThe copyrighted work in question is sports media content owned by SportShield Demo Org.\nContent description: match_highlight\nOriginal content ID: a4\n\nIDENTIFICATION OF INFRINGING MATERIAL:\nURL: https://youtube.com/watch?v=champions123\nPlatform: YOUTUBE\nContent ID on platform: champions123\n\nSTATEMENT OF GOOD FAITH:\nI have a good faith belief that the use of the described material in the manner complained of is not authorized by the copyright owner.\n\nSincerely,\nSportShield Demo Org\nlegal@sportshield.ai\n2026-04-27`,
      contactEmail: 'legal@sportshield.ai', senderName: 'SportShield Demo Org',
      status: 'sent', createdAt: new Date(Date.now() - 86400000), sentAt: new Date(Date.now() - 82800000),
      auditLog: [
        { action: 'created', performedBy: 'System', timestamp: new Date(Date.now() - 86400000), notes: 'Created from threat detection' },
        { action: 'sent', performedBy: 'Sarah Chen', timestamp: new Date(Date.now() - 82800000), notes: 'DMCA notice sent to YouTube' },
      ],
    },
    {
      id: 'dmca2', threatId: 't4', assetId: 'a3', orgId: 'o1', platform: 'instagram',
      infringingUrl: 'https://instagram.com/p/xyz789abc', noticeTemplate: 'DMCA notice for Instagram...',
      contactEmail: 'legal@sportshield.ai', senderName: 'SportShield Demo Org',
      status: 'draft', createdAt: new Date(Date.now() - 3600000),
      auditLog: [
        { action: 'created', performedBy: 'System', timestamp: new Date(Date.now() - 3600000), notes: 'Created from threat' },
      ],
    }
  ];
  for (const d of dmcas) await db.collection('dmca').doc(d.id).set(d);

  console.log('✅ Database seeded successfully!');
  process.exit(0);
}

seed().catch(console.error);

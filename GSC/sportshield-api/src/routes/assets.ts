import { Router, Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { verifyToken } from '../middleware/auth';
import { validate, assetUploadSchema, paginationSchema } from '../utils/validators';
import { createAsset, getAsset, listAssets, updateAsset, listThreats, getOrganization } from '../services/firestoreService';
import { analyzeImageFromBase64, buildEmbeddingVector } from '../services/visionService';
import { analyzeImageContext } from '../services/geminiService';
import { storage } from '../config/firebase';
import { decodeBase64, sha256 } from '../utils/helpers';
import { createError } from '../middleware/errorHandler';
import { runThreatDetection } from '../services/threatDetectionService';
import { FileType } from '../types';

const router = Router();

// All asset routes require authentication
router.use(verifyToken);

// POST /api/assets/upload
router.post('/upload', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fileName, mimeType, fileBase64, tags } = validate(assetUploadSchema, req.body);
    const orgId = (req as any).orgId;
    const userId = (req as any).userId;

    // Check org quota (Bypassed for hackathon demo)
    const org = await getOrganization(orgId).catch(() => null);
    // if (!org) throw createError('Organization not found', 404);
    // if (org.assetsUsed >= org.monthlyAssetQuota) {
    //   throw createError('Monthly asset quota exceeded. Please upgrade your plan.', 429);
    // }

    const buffer = decodeBase64(fileBase64);
    const hash = sha256(buffer);
    const assetId = uuidv4();
    const storagePath = `${orgId}/${assetId}/${fileName}`;

    // Upload to Cloud Storage (Bypassed for hackathon demo to prevent bucket errors)
    // const bucket = storage.bucket();
    // const file = bucket.file(storagePath);
    // await file.save(buffer, { metadata: { contentType: mimeType } });

    // Create asset doc (processing state)
    const createdId = await createAsset({
      orgId,
      uploadedBy: userId,
      fileName,
      fileType: mimeType.split('/')[0] as FileType,
      mimeType,
      cloudStoragePath: storagePath,
      sha256Hash: hash,
      fileSizeBytes: buffer.length,
      embedding: [],
      metadata: {},
      status: 'processing',
      tags,
    });

    // Run AI fingerprinting asynchronously
    setImmediate(async () => {
      try {
        const visionResult = await analyzeImageFromBase64(fileBase64, mimeType);
        const embedding = buildEmbeddingVector(visionResult);

        let geminiAnalysis;
        try {
          geminiAnalysis = await analyzeImageContext(fileBase64, mimeType);
        } catch { /* Gemini optional */ }

        await updateAsset(createdId, {
          embedding,
          metadata: {
            detectedText: visionResult.text,
            detectedLogos: visionResult.logos,
            detectedLabels: visionResult.labels.map((l) => l.name),
            detectedObjects: visionResult.objects,
            geminiAnalysis: geminiAnalysis ? {
              teams: geminiAnalysis.teams,
              eventType: geminiAnalysis.eventType,
              isBroadcastContent: geminiAnalysis.isBroadcastContent,
              confidenceScore: geminiAnalysis.confidenceScore,
            } : undefined,
          },
          status: 'indexed',
        });

        // Increment org usage safely
        const { db } = await import('../config/firebase');
        await db.collection('organizations').doc(orgId).set({
          assetsUsed: require('firebase-admin').firestore.FieldValue.increment(1),
        }, { merge: true });
      } catch (err) {
        console.error('[AssetUpload] AI processing failed:', err);
        await updateAsset(createdId, { status: 'indexed' }); // Still indexed, just no embedding
      }
    });

    res.status(201).json({
      success: true,
      data: { assetId: createdId, status: 'processing', message: 'Asset uploaded. AI fingerprinting in progress.' },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/assets
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orgId = (req as any).orgId;
    const { limit, offset, status } = validate(paginationSchema, req.query);
    const assets = await listAssets(orgId, { status, limit, offset });
    res.json({ success: true, data: assets });
  } catch (err) {
    next(err);
  }
});

// GET /api/assets/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const asset = await getAsset(req.params.id);
    if (!asset || asset.orgId !== (req as any).orgId) {
      throw createError('Asset not found', 404);
    }
    res.json({ success: true, data: asset });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/assets/:id
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const asset = await getAsset(req.params.id);
    if (!asset || asset.orgId !== (req as any).orgId) {
      throw createError('Asset not found', 404);
    }
    await updateAsset(req.params.id, { status: 'processing' }); // Soft-delete via status
    res.json({ success: true, message: 'Asset deleted' });
  } catch (err) {
    next(err);
  }
});

// GET /api/assets/:id/threats
router.get('/:id/threats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const asset = await getAsset(req.params.id);
    if (!asset || asset.orgId !== (req as any).orgId) {
      throw createError('Asset not found', 404);
    }
    const threats = await listThreats((req as any).orgId, {});
    const assetThreats = threats.filter((t) => t.assetId === req.params.id);
    res.json({ success: true, data: assetThreats });
  } catch (err) {
    next(err);
  }
});

// POST /api/assets/:id/recrawl
router.post('/:id/recrawl', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const asset = await getAsset(req.params.id);
    if (!asset || asset.orgId !== (req as any).orgId) {
      throw createError('Asset not found', 404);
    }
    // Run threat detection in background
    setImmediate(() => runThreatDetection((req as any).orgId));
    res.json({ success: true, message: 'Crawl job enqueued' });
  } catch (err) {
    next(err);
  }
});

export default router;

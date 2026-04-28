import { Router, Request, Response, NextFunction } from 'express';
import { verifyToken, requireRole } from '../middleware/auth';
import { validate, dmcaCreateSchema, paginationSchema } from '../utils/validators';
import {
  getThreat, getAsset, getOrganization,
  createDMCA, getDMCA, listDMCA, updateDMCA, appendAuditLog,
} from '../services/firestoreService';
import { generateDMCANotice } from '../services/dmcaAutomationService';
import { createError } from '../middleware/errorHandler';
import admin from '../config/firebase';

const router = Router();
router.use(verifyToken);

// POST /api/dmca/create
router.post('/create', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { threatId, contactEmail, senderName } = validate(dmcaCreateSchema, req.body);
    const orgId = (req as any).orgId;

    const threat = await getThreat(threatId);
    if (!threat || threat.orgId !== orgId) throw createError('Threat not found', 404);

    const asset = await getAsset(threat.assetId);
    const org = await getOrganization(orgId);
    if (!asset || !org) throw createError('Asset or organization not found', 404);

    const noticeText = generateDMCANotice({
      threat,
      assetId: asset.id,
      orgName: org.name,
      senderName,
      contactEmail,
      contentDescription: asset.metadata.geminiAnalysis?.eventType,
    });

    const workflowId = await createDMCA({
      threatId,
      assetId: threat.assetId,
      orgId,
      platform: threat.platform,
      platformContentId: threat.platformContentId,
      infringingUrl: threat.detectedUrl,
      noticeTemplate: noticeText,
      contactEmail,
      senderName,
      status: 'draft',
    });

    // Append audit entry
    await appendAuditLog(workflowId, {
      action: 'created',
      performedBy: (req as any).userId,
      timestamp: admin.firestore.Timestamp.now(),
      notes: 'DMCA workflow created from threat',
    });

    res.status(201).json({ success: true, data: { workflowId } });
  } catch (err) { next(err); }
});

// GET /api/dmca
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { limit, offset, status } = validate(paginationSchema, req.query);
    const workflows = await listDMCA((req as any).orgId, { status, limit, offset });
    res.json({ success: true, data: workflows });
  } catch (err) { next(err); }
});

// GET /api/dmca/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workflow = await getDMCA(req.params.id);
    if (!workflow || workflow.orgId !== (req as any).orgId) throw createError('DMCA workflow not found', 404);
    res.json({ success: true, data: workflow });
  } catch (err) { next(err); }
});

// GET /api/dmca/:id/preview
router.get('/:id/preview', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workflow = await getDMCA(req.params.id);
    if (!workflow || workflow.orgId !== (req as any).orgId) throw createError('Not found', 404);
    res.json({ success: true, data: { noticeText: workflow.noticeTemplate } });
  } catch (err) { next(err); }
});

// POST /api/dmca/:id/send
router.post('/:id/send', requireRole('owner', 'admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workflow = await getDMCA(req.params.id);
    if (!workflow || workflow.orgId !== (req as any).orgId) throw createError('Not found', 404);
    if (workflow.status !== 'draft') throw createError('Only draft workflows can be sent', 400);

    await updateDMCA(req.params.id, { status: 'sent', sentAt: new Date() as any });
    await appendAuditLog(req.params.id, {
      action: 'sent',
      performedBy: (req as any).userId,
      timestamp: admin.firestore.Timestamp.now(),
      notes: `DMCA notice sent to ${workflow.platform}`,
    });

    res.json({ success: true, message: 'DMCA notice marked as sent' });
  } catch (err) { next(err); }
});

// POST /api/dmca/:id/withdraw
router.post('/:id/withdraw', requireRole('owner', 'admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const workflow = await getDMCA(req.params.id);
    if (!workflow || workflow.orgId !== (req as any).orgId) throw createError('Not found', 404);

    await updateDMCA(req.params.id, { status: 'rejected' });
    await appendAuditLog(req.params.id, {
      action: 'withdrawn',
      performedBy: (req as any).userId,
      timestamp: admin.firestore.Timestamp.now(),
      notes: req.body.reason || 'Withdrawn by user',
    });

    res.json({ success: true, message: 'DMCA workflow withdrawn' });
  } catch (err) { next(err); }
});

export default router;

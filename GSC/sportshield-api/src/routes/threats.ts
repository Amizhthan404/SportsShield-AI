import { Router, Request, Response, NextFunction } from 'express';
import { verifyToken } from '../middleware/auth';
import { validate, paginationSchema, threatFlagSchema } from '../utils/validators';
import { getThreat, listThreats, updateThreat, getThreatStats } from '../services/firestoreService';
import { createError } from '../middleware/errorHandler';

const router = Router();
router.use(verifyToken);

// GET /api/threats/stats  (must come before /:id)
router.get('/stats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await getThreatStats((req as any).orgId);
    res.json({ success: true, data: stats });
  } catch (err) { next(err); }
});

// GET /api/threats
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { limit, offset, status, platform } = validate(paginationSchema, req.query);
    const threats = await listThreats((req as any).orgId, { status, platform, limit, offset });
    res.json({ success: true, data: threats });
  } catch (err) { next(err); }
});

// GET /api/threats/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const threat = await getThreat(req.params.id);
    if (!threat || threat.orgId !== (req as any).orgId) throw createError('Threat not found', 404);
    res.json({ success: true, data: threat });
  } catch (err) { next(err); }
});

// POST /api/threats/:id/flag  (mark as false positive)
router.post('/:id/flag', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { notes, reason } = validate(threatFlagSchema, req.body);
    const threat = await getThreat(req.params.id);
    if (!threat || threat.orgId !== (req as any).orgId) throw createError('Threat not found', 404);

    await updateThreat(req.params.id, {
      status: 'rejected',
      reviewedBy: (req as any).userId,
      reviewedAt: new Date() as any,
      notes: `[${reason}] ${notes || ''}`,
    });
    res.json({ success: true, message: 'Threat flagged as false positive' });
  } catch (err) { next(err); }
});

// POST /api/threats/:id/escalate
router.post('/:id/escalate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const threat = await getThreat(req.params.id);
    if (!threat || threat.orgId !== (req as any).orgId) throw createError('Threat not found', 404);

    await updateThreat(req.params.id, {
      status: 'escalated',
      reviewedBy: (req as any).userId,
      reviewedAt: new Date() as any,
    });
    res.json({ success: true, message: 'Threat escalated for DMCA action', data: { threatId: req.params.id } });
  } catch (err) { next(err); }
});

// POST /api/threats/:id/review
router.post('/:id/review', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const threat = await getThreat(req.params.id);
    if (!threat || threat.orgId !== (req as any).orgId) throw createError('Threat not found', 404);

    await updateThreat(req.params.id, {
      reviewedBy: (req as any).userId,
      reviewedAt: new Date() as any,
      notes: req.body.notes,
    });
    res.json({ success: true, message: 'Threat marked as reviewed' });
  } catch (err) { next(err); }
});

export default router;

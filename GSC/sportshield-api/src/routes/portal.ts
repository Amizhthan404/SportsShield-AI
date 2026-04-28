import { Router, Request, Response, NextFunction } from 'express';
import { validate, portalLoginSchema } from '../utils/validators';
import { createGuestUser, findGuestByToken } from '../services/firestoreService';
import { generateToken, addHours, hashPII } from '../utils/helpers';
import { CONSTANTS } from '../config/constants';

const router = Router();

// POST /api/portal/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, gdprConsent, orgId } = validate(portalLoginSchema, req.body);

    const sessionToken = generateToken(32);
    const now = new Date();
    const expiry = addHours(now, CONSTANTS.SESSION_TTL_HOURS);

    const guestId = await createGuestUser({
      orgId,
      name,
      email,
      gdprConsent,
      gdprConsentTimestamp: now as any,
      ipAddress: hashPII(req.ip || 'unknown'),
      sessionToken,
      sessionExpiry: expiry as any,
      deviceInfo: {
        userAgent: req.headers['user-agent'] || '',
        platform: (req.headers['sec-ch-ua-platform'] as string) || '',
      },
    });

    res.status(201).json({
      success: true,
      data: {
        sessionToken,
        expiresAt: expiry.toISOString(),
        user: { id: guestId, name, email, orgId },
      },
    });
  } catch (err) { next(err); }
});

// GET /api/portal/verify
router.get('/verify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers['x-session-token'] as string;
    if (!token) {
      res.status(401).json({ success: false, error: 'Missing session token' });
      return;
    }

    const guest = await findGuestByToken(token);
    if (!guest) {
      res.status(401).json({ success: false, error: 'Invalid session token' });
      return;
    }

    const expiry = (guest.sessionExpiry as any).toDate ? (guest.sessionExpiry as any).toDate() : new Date(guest.sessionExpiry as any);
    if (expiry < new Date()) {
      res.status(401).json({ success: false, error: 'Session expired' });
      return;
    }

    res.json({ success: true, data: { name: guest.name, email: guest.email, orgId: guest.orgId } });
  } catch (err) { next(err); }
});

// GET /api/portal/:orgId/config — public branding config
router.get('/:orgId/config', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { db } = await import('../config/firebase');
    const orgDoc = await db.collection('organizations').doc(req.params.orgId).get();

    if (!orgDoc.exists) {
      res.status(404).json({ success: false, error: 'Organization not found' });
      return;
    }

    const org = orgDoc.data()!;
    // Return only public branding fields
    res.json({
      success: true,
      data: { orgId: req.params.orgId, orgName: org.name, primaryColor: '#3B82F6' },
    });
  } catch (err) { next(err); }
});

export default router;

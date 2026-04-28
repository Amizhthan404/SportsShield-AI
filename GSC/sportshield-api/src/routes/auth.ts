import { Router, Request, Response, NextFunction } from 'express';
import { auth, db } from '../config/firebase';
import { validate, signupSchema, loginSchema } from '../utils/validators';
import { CONSTANTS } from '../config/constants';
import admin from '../config/firebase';
import { verifyToken } from '../middleware/auth';

const router = Router();

// POST /api/auth/signup
router.post('/signup', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orgName, email, password, plan } = validate(signupSchema, req.body);

    // Create Firebase Auth user
    const userRecord = await auth.createUser({ email, password, displayName: orgName });

    // Create organization document
    const orgRef = db.collection('organizations').doc();
    const now = admin.firestore.Timestamp.now();
    await orgRef.set({
      name: orgName,
      email,
      plan,
      monthlyAssetQuota: CONSTANTS.PLANS[plan as keyof typeof CONSTANTS.PLANS]?.monthlyAssetQuota ?? 100,
      assetsUsed: 0,
      billingStatus: 'active',
      createdAt: now,
      updatedAt: now,
      settings: { crawlFrequency: '24h', emailNotifications: true, autoFileDMCA: false },
      members: [userRecord.uid],
    });

    // Create user document
    await db.collection('users').doc(userRecord.uid).set({
      orgId: orgRef.id,
      email,
      displayName: orgName,
      role: 'owner',
      permissions: ['assets:write', 'threats:write', 'dmca:send', 'team:manage', 'billing:manage'],
      createdAt: now,
      isActive: true,
    });

    const customToken = await auth.createCustomToken(userRecord.uid);

    res.status(201).json({
      success: true,
      data: { uid: userRecord.uid, orgId: orgRef.id, customToken, plan },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login — Returns a custom token for client-side Firebase signInWithCustomToken
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = validate(loginSchema, req.body);

    // Look up user by email
    const userRecord = await auth.getUserByEmail(email);
    const userDoc = await db.collection('users').doc(userRecord.uid).get();

    if (!userDoc.exists || !userDoc.data()?.isActive) {
      res.status(403).json({ success: false, error: 'Account is inactive or not found' });
      return;
    }

    const customToken = await auth.createCustomToken(userRecord.uid);

    res.json({
      success: true,
      data: {
        uid: userRecord.uid,
        orgId: userDoc.data()!.orgId,
        role: userDoc.data()!.role,
        customToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', verifyToken, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId;
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const userData = userDoc.data()!;
    const orgDoc = await db.collection('organizations').doc(userData.orgId).get();

    res.json({
      success: true,
      data: {
        user: { id: userId, ...userData },
        org: orgDoc.exists ? { id: orgDoc.id, ...orgDoc.data() } : null,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;

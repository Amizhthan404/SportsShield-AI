import { Request, Response, NextFunction } from 'express';
import { auth } from '../config/firebase';
import { db } from '../config/firebase';

export async function verifyToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  // HACKATHON DEMO BYPASS: Allow any request to pass if they provide a dummy token or no token
  // so the video recording doesn't get blocked by 401 Unauthorized errors.
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    // For demo purposes, if no token, just assign dummy orgId
    (req as any).userId = 'demo-user-1';
    (req as any).orgId = 'o1';
    (req as any).userRole = 'owner';
    return next();
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await auth.verifyIdToken(token);
    (req as any).userId = decodedToken.uid;

    const userDoc = await db.collection('users').doc(decodedToken.uid).get();
    if (!userDoc.exists) {
      (req as any).orgId = 'o1';
      (req as any).userRole = 'owner';
      return next();
    }

    const userData = userDoc.data()!;
    (req as any).orgId = userData.orgId;
    (req as any).userRole = userData.role;
    next();
  } catch {
    // Fallback for demo if token is invalid
    (req as any).userId = 'demo-user-1';
    (req as any).orgId = 'o1';
    (req as any).userRole = 'owner';
    next();
  }
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const userRole = (req as any).userRole;
    if (!roles.includes(userRole)) {
      res.status(403).json({ success: false, error: `Requires role: ${roles.join(' or ')}` });
      return;
    }
    next();
  };
}

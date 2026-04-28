import { db } from '../config/firebase';
import { Asset, Threat, DMCAWorkflow, Organization, GuestUser, User, AuditLogEntry } from '../types';
import admin from '../config/firebase';

const FieldValue = admin.firestore.FieldValue;

// ─── Organizations ───────────────────────────────────────────────────────────

export async function getOrganization(orgId: string): Promise<Organization | null> {
  const doc = await db.collection('organizations').doc(orgId).get();
  return doc.exists ? ({ id: doc.id, ...doc.data() } as Organization) : null;
}

export async function updateOrganization(orgId: string, data: Partial<Organization>): Promise<void> {
  await db.collection('organizations').doc(orgId).update({ ...data, updatedAt: new Date() });
}

// ─── Users ───────────────────────────────────────────────────────────────────

export async function getUser(userId: string): Promise<User | null> {
  const doc = await db.collection('users').doc(userId).get();
  return doc.exists ? ({ id: doc.id, ...doc.data() } as User) : null;
}

export async function listOrgUsers(orgId: string): Promise<User[]> {
  const snap = await db.collection('users').where('orgId', '==', orgId).where('isActive', '==', true).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as User));
}

// ─── Assets ──────────────────────────────────────────────────────────────────

export async function createAsset(asset: Omit<Asset, 'id' | 'uploadedAt' | 'threatCount'>): Promise<string> {
  const docRef = db.collection('assets').doc();
  await docRef.set({ ...asset, uploadedAt: new Date(), threatCount: 0 });
  return docRef.id;
}

export async function getAsset(assetId: string): Promise<Asset | null> {
  const doc = await db.collection('assets').doc(assetId).get();
  return doc.exists ? ({ id: doc.id, ...doc.data() } as Asset) : null;
}

export async function listAssets(
  orgId: string,
  opts: { status?: string; limit?: number; offset?: number } = {}
): Promise<Asset[]> {
  const { status, limit = 20, offset = 0 } = opts;
  let query = db.collection('assets').where('orgId', '==', orgId);
  if (status) query = query.where('status', '==', status) as any;
  const snap = await (query as any).orderBy('uploadedAt', 'desc').limit(limit).offset(offset).get();
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() } as Asset));
}

export async function updateAsset(assetId: string, data: Partial<Asset>): Promise<void> {
  await db.collection('assets').doc(assetId).update(data);
}

export async function incrementAssetThreatCount(assetId: string): Promise<void> {
  await db.collection('assets').doc(assetId).update({ threatCount: FieldValue.increment(1) });
}

export async function listAllAssetsForOrg(orgId: string): Promise<Asset[]> {
  const snap = await db.collection('assets').where('orgId', '==', orgId).where('status', '==', 'indexed').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Asset));
}

// ─── Threats ─────────────────────────────────────────────────────────────────

export async function createThreat(threat: Omit<Threat, 'id' | 'detectedAt'>): Promise<string> {
  const docRef = db.collection('threats').doc();
  await docRef.set({ ...threat, detectedAt: new Date() });
  return docRef.id;
}

export async function getThreat(threatId: string): Promise<Threat | null> {
  const doc = await db.collection('threats').doc(threatId).get();
  return doc.exists ? ({ id: doc.id, ...doc.data() } as Threat) : null;
}

export async function listThreats(
  orgId: string,
  opts: { status?: string; platform?: string; limit?: number; offset?: number } = {}
): Promise<Threat[]> {
  const { status, platform, limit = 50, offset = 0 } = opts;
  let query = db.collection('threats').where('orgId', '==', orgId);
  if (status) query = query.where('status', '==', status) as any;
  if (platform) query = query.where('platform', '==', platform) as any;
  const snap = await (query as any).orderBy('detectedAt', 'desc').limit(limit).offset(offset).get();
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() } as Threat));
}

export async function updateThreat(threatId: string, data: Partial<Threat>): Promise<void> {
  await db.collection('threats').doc(threatId).update(data);
}

export async function getThreatStats(orgId: string): Promise<Record<string, number>> {
  const snap = await db.collection('threats').where('orgId', '==', orgId).get();
  const stats: Record<string, number> = { total: 0 };
  snap.docs.forEach((d) => {
    const data = d.data() as Threat;
    stats.total++;
    stats[data.status] = (stats[data.status] || 0) + 1;
    stats[`platform_${data.platform}`] = (stats[`platform_${data.platform}`] || 0) + 1;
  });
  return stats;
}

// ─── DMCA Workflows ───────────────────────────────────────────────────────────

export async function createDMCA(workflow: Omit<DMCAWorkflow, 'id' | 'createdAt' | 'auditLog'>): Promise<string> {
  const docRef = db.collection('dmcaWorkflows').doc();
  await docRef.set({ ...workflow, createdAt: new Date(), auditLog: [] });
  return docRef.id;
}

export async function getDMCA(workflowId: string): Promise<DMCAWorkflow | null> {
  const doc = await db.collection('dmcaWorkflows').doc(workflowId).get();
  return doc.exists ? ({ id: doc.id, ...doc.data() } as DMCAWorkflow) : null;
}

export async function listDMCA(
  orgId: string,
  opts: { status?: string; limit?: number; offset?: number } = {}
): Promise<DMCAWorkflow[]> {
  const { status, limit = 20, offset = 0 } = opts;
  let query = db.collection('dmcaWorkflows').where('orgId', '==', orgId);
  if (status) query = query.where('status', '==', status) as any;
  const snap = await (query as any).orderBy('createdAt', 'desc').limit(limit).offset(offset).get();
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() } as DMCAWorkflow));
}

export async function updateDMCA(workflowId: string, data: Partial<DMCAWorkflow>): Promise<void> {
  await db.collection('dmcaWorkflows').doc(workflowId).update(data);
}

export async function appendAuditLog(workflowId: string, entry: AuditLogEntry): Promise<void> {
  await db.collection('dmcaWorkflows').doc(workflowId).update({
    auditLog: FieldValue.arrayUnion(entry),
  });
}

// ─── Guest Users ──────────────────────────────────────────────────────────────

export async function createGuestUser(guest: Omit<GuestUser, 'id' | 'createdAt'>): Promise<string> {
  const docRef = db.collection('guestUsers').doc();
  await docRef.set({ ...guest, createdAt: new Date() });
  return docRef.id;
}

export async function findGuestByToken(sessionToken: string): Promise<GuestUser | null> {
  const snap = await db.collection('guestUsers').where('sessionToken', '==', sessionToken).limit(1).get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { id: doc.id, ...doc.data() } as GuestUser;
}

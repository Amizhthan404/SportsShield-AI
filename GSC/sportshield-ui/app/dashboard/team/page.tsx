'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/lib/firebase';
import { collection, query, onSnapshot, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore';

const ROLE_CFG: Record<string, { label: string; color: string; bg: string; desc: string }> = {
  owner: { label: 'Owner', color: '#a78bfa', bg: 'rgba(139,92,246,0.12)', desc: 'Full access including billing' },
  admin: { label: 'Admin', color: '#60a5fa', bg: 'rgba(59,130,246,0.12)', desc: 'Can file DMCA & manage team' },
  analyst: { label: 'Analyst', color: '#fbbf24', bg: 'rgba(245,158,11,0.12)', desc: 'Can review & flag threats' },
  viewer: { label: 'Viewer', color: '#94a3b8', bg: 'rgba(148,163,184,0.1)', desc: 'Read-only access' },
};

function timeAgo(date: Date): string {
  if (!date) return 'Unknown';
  const diff = Date.now() - date.getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 2) return 'Just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${d}d ago`;
}

export default function TeamPage() {
  const [team, setTeam] = useState<any[]>([]);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'analyst' });
  const [inviting, setInviting] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState(false);

  useEffect(() => {
    // Real-time listener for the team (users)
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTeam(usersData);
    });
    return () => unsubscribe();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    try {
      // Create a pending invite in the users collection
      await addDoc(collection(db, 'users'), {
        email: inviteForm.email,
        displayName: inviteForm.email.split('@')[0],
        role: inviteForm.role,
        isActive: false,
        createdAt: new Date(),
      });
      setInviteSuccess(true);
      setTimeout(() => {
        setInviteSuccess(false);
        setShowInvite(false);
        setInviteForm({ email: '', role: 'analyst' });
      }, 2000);
    } catch (err) {
      console.error('Failed to invite user', err);
    } finally {
      setInviting(false);
    }
  };

  const updateRole = async (id: string, newRole: string) => {
    await updateDoc(doc(db, 'users', id), { role: newRole });
  };

  const removeMember = async (id: string) => {
    await deleteDoc(doc(db, 'users', id));
  };

  const roleCounts = Object.keys(ROLE_CFG).reduce((acc, r) => {
    acc[r] = team.filter(m => m.role === r).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="p-8 max-w-[960px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-xl font-semibold text-white">Team</h1>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-xs text-slate-500">{team.length} members · {team.filter(m => m.isActive).length} active</p>
          </div>
        </div>
        <button onClick={() => setShowInvite(true)}
          className="px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>
          + Invite member
        </button>
      </div>

      {/* Roles overview */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        {Object.entries(ROLE_CFG).map(([role, cfg]) => (
          <div key={role} className="p-4 rounded-xl border" style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md" style={{ color: cfg.color, background: cfg.bg }}>
                {cfg.label}
              </span>
              <span className="text-lg font-bold text-white">{roleCounts[role] || 0}</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">{cfg.desc}</p>
          </div>
        ))}
      </div>

      {/* Members table */}
      <div className="rounded-xl border overflow-hidden" style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
          <p className="text-sm font-medium text-slate-200">Members</p>
        </div>

        <table className="w-full">
          <thead>
            <tr className="border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
              {['User', 'Role', 'Joined', 'Status', ''].map(h => (
                <th key={h} className="px-6 py-3.5 text-left text-[11px] font-medium text-slate-600 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.03)' }}>
            {team.map((member, i) => {
              const cfg = ROLE_CFG[member.role] || ROLE_CFG.viewer;
              const date = member.createdAt?.toDate ? member.createdAt.toDate() : new Date(member.createdAt || Date.now());
              return (
                <motion.tr key={member.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                  className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 relative"
                        style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>
                        {(member.displayName || member.email || 'U')[0].toUpperCase()}
                        <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 ${member.isActive ? 'bg-emerald-500' : 'bg-slate-700'}`}
                          style={{ borderColor: '#0c1221' }} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-200 leading-none">{member.displayName || 'Pending User'}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-md"
                      style={{ color: cfg.color, background: cfg.bg }}>{cfg.label}</span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">{timeAgo(date)}</td>
                  <td className="px-6 py-4">
                    {member.isActive
                      ? <span className="flex items-center gap-1.5 text-xs text-emerald-400"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Active</span>
                      : <span className="flex items-center gap-1.5 text-xs text-slate-600"><span className="w-1.5 h-1.5 rounded-full bg-slate-700" />Invited</span>}
                  </td>
                  <td className="px-6 py-4">
                    {member.role !== 'owner' && (
                      <div className="flex items-center gap-2">
                        <select value={member.role}
                          onChange={e => updateRole(member.id, e.target.value)}
                          className="text-xs py-1.5 px-2 rounded-md text-slate-400 outline-none cursor-pointer"
                          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.06)' }}>
                          <option value="admin">Admin</option>
                          <option value="analyst">Analyst</option>
                          <option value="viewer">Viewer</option>
                        </select>
                        <button onClick={() => removeMember(member.id)}
                          className="text-xs text-slate-600 hover:text-red-400 transition-colors px-1.5 py-1 rounded"
                          title="Remove member">✕</button>
                      </div>
                    )}
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Invite Modal */}
      <AnimatePresence>
        {showInvite && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(4,9,20,0.85)', backdropFilter: 'blur(8px)' }}
            onClick={() => !inviting && setShowInvite(false)}>
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-[380px] rounded-2xl border p-6"
              style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.08)' }}>

              {inviteSuccess ? (
                <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="text-center py-6">
                  <div className="text-4xl mb-3">✓</div>
                  <p className="text-base font-semibold text-white">Invite sent</p>
                  <p className="text-xs text-slate-500 mt-1">{inviteForm.email} will receive an email shortly</p>
                </motion.div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-base font-semibold text-white">Invite team member</h3>
                    <button onClick={() => setShowInvite(false)} className="text-slate-600 hover:text-slate-300 transition-colors text-lg">✕</button>
                  </div>

                  <form onSubmit={handleInvite} className="space-y-4">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1.5">Work email</label>
                      <input type="email" required placeholder="colleague@company.com"
                        value={inviteForm.email} onChange={e => setInviteForm({ ...inviteForm, email: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-lg text-sm text-slate-200 placeholder-slate-600 outline-none"
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }} />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1.5">Role</label>
                      <select value={inviteForm.role} onChange={e => setInviteForm({ ...inviteForm, role: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-lg text-sm text-slate-300 outline-none cursor-pointer"
                        style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                        <option value="admin">Admin — Can file DMCA & manage team</option>
                        <option value="analyst">Analyst — Can review threats</option>
                        <option value="viewer">Viewer — Read-only access</option>
                      </select>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button type="button" onClick={() => setShowInvite(false)}
                        className="flex-1 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-300 transition-colors"
                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>Cancel</button>
                      <button type="submit" disabled={inviting}
                        className="flex-1 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-60 transition-opacity"
                        style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>
                        {inviting ? 'Sending...' : 'Send invite'}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

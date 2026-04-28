'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/lib/firebase';
import { collection, query, onSnapshot, doc, updateDoc, orderBy, limit } from 'firebase/firestore';

const PLATFORM_CFG: Record<string, { color: string; bg: string }> = {
  youtube: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
  twitter: { color: '#1d9bf0', bg: 'rgba(29,155,240,0.1)' },
  tiktok: { color: '#fe2c55', bg: 'rgba(254,44,85,0.1)' },
  instagram: { color: '#c13584', bg: 'rgba(193,53,132,0.1)' },
  web: { color: '#64748b', bg: 'rgba(100,116,139,0.1)' },
};

const STATUS_CFG: Record<string, { label: string; dot: string }> = {
  pending_review: { label: 'Pending Review', dot: '#f59e0b' },
  dmca_filed: { label: 'DMCA Filed', dot: '#8b5cf6' },
  removed: { label: 'Removed', dot: '#10b981' },
  rejected: { label: 'False Positive', dot: '#475569' },
  escalated: { label: 'Escalated', dot: '#ef4444' },
};

function timeAgo(date: Date): string {
  if (!date) return 'Just now';
  const diff = Date.now() - date.getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 2) return 'Just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${d}d ago`;
}

function SimilarityBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = pct >= 96 ? '#ef4444' : pct >= 94 ? '#f59e0b' : '#8b5cf6';
  return (
    <div className="flex items-center gap-2">
      <div className="w-12 h-1 rounded-full bg-slate-800">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-xs font-mono font-medium" style={{ color }}>{pct}%</span>
    </div>
  );
}

export default function ThreatsPage() {
  const [threats, setThreats] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPlatform, setFilterPlatform] = useState('all');
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    // Real-time listener on the 'threats' collection
    const q = query(collection(db, 'threats'), orderBy('detectedAt', 'desc'), limit(100));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setThreats(data);
    });
    return () => unsubscribe();
  }, []);

  const filtered = threats
    .filter(t => filterStatus === 'all' || t.status === filterStatus)
    .filter(t => filterPlatform === 'all' || t.platform === filterPlatform);

  const stats = {
    total: threats.length,
    pending: threats.filter(t => t.status === 'pending_review').length,
    dmca: threats.filter(t => t.status === 'dmca_filed').length,
    removed: threats.filter(t => t.status === 'removed').length,
  };

  const flag = async (id: string) => {
    await updateDoc(doc(db, 'threats', id), { status: 'rejected' });
  };

  const escalate = async (id: string) => {
    await updateDoc(doc(db, 'threats', id), { status: 'dmca_filed' });
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">Threat Log</h1>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-xs text-slate-500">Live · Firestore onSnapshot active</p>
          </div>
        </div>
        <button className="px-4 py-2 rounded-lg text-xs font-medium text-white"
          style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>↻ Run Scan</button>
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total Threats', value: stats.total, color: '#94a3b8' },
          { label: 'Pending Review', value: stats.pending, color: '#f59e0b' },
          { label: 'DMCA Filed', value: stats.dmca, color: '#8b5cf6' },
          { label: 'Content Removed', value: stats.removed, color: '#10b981' },
        ].map(s => (
          <div key={s.label} className="flex items-center gap-3 p-4 rounded-xl border"
            style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs text-slate-600 leading-tight">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 mb-4 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-slate-600 uppercase tracking-wider font-medium">Status</span>
          <div className="flex items-center gap-1 ml-2">
            {['all', 'pending_review', 'dmca_filed', 'removed', 'escalated', 'rejected'].map(s => (
              <button key={s} onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all ${filterStatus === s ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
                style={filterStatus === s ? { background: '#1d4ed8' } : { background: 'rgba(255,255,255,0.04)' }}>
                {s === 'all' ? 'All' : s.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1.5 border-l pl-4" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <span className="text-[11px] text-slate-600 uppercase tracking-wider font-medium">Platform</span>
          <div className="flex items-center gap-1 ml-2">
            {['all', 'youtube', 'twitter', 'tiktok', 'instagram', 'web'].map(p => (
              <button key={p} onClick={() => setFilterPlatform(p)}
                className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all ${filterPlatform === p ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
                style={filterPlatform === p ? { background: '#1d4ed8' } : { background: 'rgba(255,255,255,0.04)' }}>
                {p === 'all' ? 'All' : p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <span className="ml-auto text-xs text-slate-600">{filtered.length} results</span>
      </div>

      {/* Table */}
      <div className="rounded-xl border overflow-hidden" style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
        <table className="w-full">
          <thead>
            <tr className="border-b" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
              {['Platform', 'Asset', 'Infringing URL', 'Similarity', 'Matched Features', 'Detected', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-5 py-3.5 text-left text-[11px] font-medium text-slate-600 uppercase tracking-wider whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.03)' }}>
            <AnimatePresence>
              {filtered.map((t, i) => {
                const plt = PLATFORM_CFG[t.platform] || PLATFORM_CFG.web;
                const sts = STATUS_CFG[t.status] || STATUS_CFG.pending_review;
                const isSelected = selected === t.id;
                const date = t.detectedAt?.toDate ? t.detectedAt.toDate() : new Date(t.detectedAt);
                return (
                  <motion.tr key={t.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }} transition={{ delay: i * 0.03 }}
                    onClick={() => setSelected(isSelected ? null : t.id)}
                    className="hover:bg-white/[0.02] transition-colors cursor-pointer"
                    style={isSelected ? { background: 'rgba(37,99,235,0.05)' } : {}}>
                    <td className="px-5 py-3.5">
                      <span className="text-xs font-medium px-2.5 py-1 rounded-md capitalize"
                        style={{ background: plt.bg, color: plt.color }}>{t.platform || 'web'}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs text-slate-400 max-w-[120px] truncate" title={t.assetName || t.assetId}>{t.assetName || t.assetId}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <a href={t.detectedUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
                        className="text-xs text-blue-500 hover:text-blue-400 font-mono truncate block max-w-[180px]" title={t.detectedUrl}>
                        {(t.detectedUrl || '').replace('https://', '')}
                      </a>
                    </td>
                    <td className="px-5 py-3.5"><SimilarityBar value={t.cosineSimilarity || 0.9} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex gap-1 flex-wrap">
                        {(t.matchedFeatures || []).slice(0, 2).map((f: string) => (
                          <span key={f} className="text-[11px] px-2 py-0.5 rounded-md text-slate-400"
                            style={{ background: 'rgba(255,255,255,0.05)' }}>{f}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">{timeAgo(date)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sts.dot }} />
                        <span className="text-xs text-slate-400 whitespace-nowrap">{sts.label}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5" onClick={e => e.stopPropagation()}>
                      {t.status === 'pending_review' && (
                        <div className="flex gap-2">
                          <button onClick={() => escalate(t.id)}
                            className="text-[11px] px-2.5 py-1.5 rounded-md font-medium text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 transition-colors whitespace-nowrap">
                            File DMCA
                          </button>
                          <button onClick={() => flag(t.id)}
                            className="text-[11px] px-2.5 py-1.5 rounded-md font-medium text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] transition-colors">
                            Flag
                          </button>
                        </div>
                      )}
                    </td>
                  </motion.tr>
                );
              })}
            </AnimatePresence>
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-3xl mb-3">🎯</p>
            <p className="text-sm text-slate-400 font-medium">No threats found</p>
            <p className="text-xs text-slate-600 mt-1">Run a scan to detect new threats</p>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { db } from '@/lib/firebase';
import { collection, query, onSnapshot, orderBy, limit } from 'firebase/firestore';

const chartData = [
  { date: 'Apr 21', uploads: 4, threats: 1 },
  { date: 'Apr 22', uploads: 7, threats: 3 },
  { date: 'Apr 23', uploads: 3, threats: 2 },
  { date: 'Apr 24', uploads: 12, threats: 5 },
  { date: 'Apr 25', uploads: 8, threats: 4 },
  { date: 'Apr 26', uploads: 15, threats: 7 },
  { date: 'Apr 27', uploads: 6, threats: 2 },
];

const STATUS_MAP: Record<string, { label: string; dot: string }> = {
  pending_review: { label: 'Pending', dot: '#f59e0b' },
  dmca_filed: { label: 'DMCA Filed', dot: '#8b5cf6' },
  removed: { label: 'Removed', dot: '#10b981' },
  escalated: { label: 'Escalated', dot: '#ef4444' },
};

function StatCard({ title, value, sub, trend, color }: { title: string; value: string | number; sub: string; trend?: string; color: string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const t = typeof value === 'number' ? value : 0;
    if (t === 0) { setDisplay(0); return; }
    let n = 0; const step = Math.max(1, Math.floor(t / 25));
    const iv = setInterval(() => { n = Math.min(n + step, t); setDisplay(n); if (n >= t) clearInterval(iv); }, 30);
    return () => clearInterval(iv);
  }, [value]);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="flex flex-col p-5 rounded-xl border relative overflow-hidden"
      style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
      <div className="absolute top-0 right-0 w-20 h-20 rounded-full opacity-[0.04] -mr-6 -mt-6"
        style={{ background: color }} />
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs text-slate-500 font-medium">{title}</span>
        {trend && <span className="text-[11px] font-semibold" style={{ color: trend.startsWith('↑') ? '#10b981' : '#ef4444' }}>{trend}</span>}
      </div>
      <p className="text-3xl font-bold text-white tracking-tight">
        {typeof value === 'number' ? display.toLocaleString() : value}
      </p>
      <p className="text-xs text-slate-600 mt-1.5">{sub}</p>
    </motion.div>
  );
}

function timeAgo(date: Date): string {
  if (!date) return 'Just now';
  const diff = Date.now() - date.getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  if (m < 2) return 'Just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [threats, setThreats] = useState<any[]>([]);
  const [assetsCount, setAssetsCount] = useState(0);

  useEffect(() => {
    const s = localStorage.getItem('user');
    if (s) setUser(JSON.parse(s));

    // Real-time listener for threats
    const qThreats = query(collection(db, 'threats'), orderBy('detectedAt', 'desc'), limit(5));
    const unThreats = onSnapshot(qThreats, (snapshot) => {
      setThreats(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Real-time listener for assets
    const qAssets = query(collection(db, 'assets'));
    const unAssets = onSnapshot(qAssets, (snapshot) => {
      setAssetsCount(snapshot.size);
    });

    return () => { unThreats(); unAssets(); };
  }, []);

  const stats = {
    pending: threats.filter(t => t.status === 'pending_review').length,
    dmca: threats.filter(t => t.status === 'dmca_filed').length,
    removed: threats.filter(t => t.status === 'removed').length,
  };

  return (
    <div className="p-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">Command Center</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Welcome back, <span className="text-slate-300">{user?.name || 'User'}</span> · <span className="text-emerald-400">Live DB Active</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 border transition-colors hover:bg-white/[0.04]"
            style={{ borderColor: 'rgba(255,255,255,0.08)' }}>↻ Run Scan</button>
          <button className="px-4 py-2 rounded-lg text-xs font-medium text-white"
            style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>+ Upload Asset</button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        <StatCard title="Protected Assets" value={assetsCount} sub="Total uploaded" color="#3b82f6" />
        <StatCard title="Threats Detected" value={threats.length} sub="Recent threats" color="#ef4444" />
        <StatCard title="DMCA Actions" value={stats.dmca} sub="Currently filed" color="#8b5cf6" />
        <StatCard title="Assets Indexed" value={assetsCount} sub="Ready for scanning" color="#06b6d4" />
        <StatCard title="Pending Review" value={stats.pending} sub="Needs attention" color="#f59e0b" />
        <StatCard title="Removed" value={stats.removed} sub="Successful takedowns" color="#10b981" />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_280px] gap-4 mb-4">
        {/* Chart */}
        <div className="rounded-xl border p-5" style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-sm font-medium text-slate-200">Activity Overview</p>
              <p className="text-xs text-slate-600 mt-0.5">Asset uploads vs threats detected</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-0.5 rounded-full bg-blue-500 inline-block" />Uploads</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-0.5 rounded-full bg-red-500 inline-block" />Threats</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="ug" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="tg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ef4444" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill: '#334155', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#334155', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#e2e8f0', fontSize: 12 }} cursor={{ stroke: 'rgba(255,255,255,0.05)' }} />
              <Area type="monotone" dataKey="uploads" stroke="#3b82f6" strokeWidth={1.5} fill="url(#ug)" name="Uploads" dot={false} />
              <Area type="monotone" dataKey="threats" stroke="#ef4444" strokeWidth={1.5} fill="url(#tg)" name="Threats" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Quick Actions */}
        <div className="rounded-xl border p-5" style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
          <p className="text-sm font-medium text-slate-200 mb-4">Quick Actions</p>
          <div className="space-y-1">
            {[
              { icon: '↑', label: 'Upload Asset', href: '/dashboard/assets' },
              { icon: '◎', label: 'Run Threat Scan', href: '#' },
              { icon: '⊡', label: 'File DMCA', href: '/dashboard/dmca' },
              { icon: '◫', label: 'Invite Team Member', href: '/dashboard/team' },
              { icon: '↗', label: 'Export Report', href: '#' },
            ].map((a) => (
              <a key={a.label} href={a.href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] transition-all group cursor-pointer">
                <span className="text-slate-600 group-hover:text-slate-400 font-mono w-3 text-center">{a.icon}</span>
                <span>{a.label}</span>
                <span className="ml-auto text-slate-700 group-hover:text-slate-500">›</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Threats Table */}
      <div className="rounded-xl border overflow-hidden" style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
          <div>
            <p className="text-sm font-medium text-slate-200">Recent Threats</p>
            <p className="text-xs text-emerald-500 mt-0.5 animate-pulse">Live from Firestore</p>
          </div>
          <a href="/dashboard/threats" className="text-xs text-blue-500 hover:text-blue-400 transition-colors">View all →</a>
        </div>

        <table className="w-full">
          <thead>
            <tr className="border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
              {['Platform', 'Infringing URL', 'Similarity', 'Feature Match', 'Detected', 'Status'].map((h) => (
                <th key={h} className="px-5 py-3 text-left text-[11px] font-medium text-slate-600 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.03)' }}>
            {threats.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-500">No threats detected yet.</td>
              </tr>
            ) : threats.map((t, i) => {
              const sts = STATUS_MAP[t.status] || STATUS_MAP.pending_review;
              const date = t.detectedAt?.toDate ? t.detectedAt.toDate() : new Date(t.detectedAt);
              return (
                <motion.tr key={t.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                  className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-5 py-3.5">
                    <span className="text-xs text-slate-400 capitalize">{t.platform || 'web'}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <a href={t.detectedUrl} target="_blank" rel="noopener noreferrer"
                       className="text-xs text-blue-500 font-mono hover:text-blue-400 cursor-pointer block max-w-[200px] truncate">
                      {(t.detectedUrl || '').replace('https://', '')}
                    </a>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-14 h-1 rounded-full bg-slate-800">
                        <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.round((t.cosineSimilarity || 0.9) * 100)}%` }} />
                      </div>
                      <span className="text-xs font-mono text-slate-300">{Math.round((t.cosineSimilarity || 0.9) * 100)}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-400 truncate max-w-[120px]">
                    {(t.matchedFeatures || [])[0] || 'Unknown'}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{timeAgo(date)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sts.dot }} />
                      <span className="text-xs text-slate-400">{sts.label}</span>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

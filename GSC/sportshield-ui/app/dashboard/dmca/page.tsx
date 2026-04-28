'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DMCAWorkflow } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, query, onSnapshot, doc, updateDoc, orderBy } from 'firebase/firestore';

const statusSteps = ['draft', 'sent', 'pending_platform_response', 'resolved'];
const statusLabels: Record<string, { label: string; color: string; badge: string }> = {
  draft: { label: '📝 Draft', color: '#64748b', badge: 'badge badge-muted' },
  sent: { label: '📤 Sent', color: '#3b82f6', badge: 'badge badge-info' },
  pending_platform_response: { label: '⏳ Awaiting Response', color: '#f59e0b', badge: 'badge badge-pending' },
  resolved: { label: '✅ Resolved', color: '#10b981', badge: 'badge badge-success' },
  rejected: { label: '✗ Rejected', color: '#ef4444', badge: 'badge badge-danger' },
};

export default function DMCAPage() {
  const [workflows, setWorkflows] = useState<DMCAWorkflow[]>([]);
  const [preview, setPreview] = useState<DMCAWorkflow | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    // Real-time listener for DMCA workflows
    const q = query(collection(db, 'dmca'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as DMCAWorkflow[];
      setWorkflows(data);
    });
    return () => unsubscribe();
  }, []);

  const handleSend = async (workflow: DMCAWorkflow) => {
    try {
      const auditLog = [...(workflow.auditLog || []), { 
        action: 'sent', 
        performedBy: 'Dashboard User', 
        timestamp: new Date() as any, 
        notes: 'Sent via dashboard' 
      }];
      await updateDoc(doc(db, 'dmca', workflow.id), { 
        status: 'sent', 
        sentAt: new Date(),
        auditLog 
      });
    } catch (err) {
      console.error('Failed to update DMCA status', err);
    }
  };

  const filtered = filterStatus === 'all' ? workflows : workflows.filter((w) => w.status === filterStatus);
  const counts = {
    draft: workflows.filter((w) => w.status === 'draft').length,
    sent: workflows.filter((w) => w.status === 'sent').length,
    pending: workflows.filter((w) => w.status === 'pending_platform_response').length,
    resolved: workflows.filter((w) => w.status === 'resolved').length,
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-black mb-2 gradient-text">📋 DMCA Workflows</h1>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <p className="text-xs text-slate-500">Live · Synced with Firestore</p>
        </div>
      </div>

      {/* Kanban-style status overview */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Draft', count: counts.draft, color: '#64748b', icon: '📝' },
          { label: 'Sent', count: counts.sent, color: '#3b82f6', icon: '📤' },
          { label: 'Awaiting', count: counts.pending, color: '#f59e0b', icon: '⏳' },
          { label: 'Resolved', count: counts.resolved, color: '#10b981', icon: '✅' },
        ].map((col) => (
          <motion.div key={col.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="glass-card p-4 text-center cursor-pointer hover:scale-[1.02] transition-transform"
            onClick={() => setFilterStatus(col.label.toLowerCase() === 'awaiting' ? 'pending_platform_response' : col.label.toLowerCase())}>
            <div className="text-2xl mb-2">{col.icon}</div>
            <p className="text-2xl font-black" style={{ color: col.color }}>{col.count}</p>
            <p className="text-xs text-slate-500 mt-1">{col.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2 mb-6">
        {['all', 'draft', 'sent', 'pending_platform_response', 'resolved'].map((s) => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${filterStatus === s ? 'text-white' : 'text-slate-400 hover:text-slate-200'}`}
            style={filterStatus === s ? { background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)' } : { background: 'rgba(30,41,59,0.6)' }}>
            {s === 'all' ? 'All' : s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Workflow Cards */}
      <div className="space-y-4">
        <AnimatePresence>
          {filtered.length === 0 ? (
            <div className="glass-card p-16 text-center">
              <div className="text-5xl mb-4">📭</div>
              <p className="text-slate-400 font-medium">No DMCA workflows found</p>
              <p className="text-slate-600 text-sm mt-1">File a DMCA from the Threat Log to start</p>
            </div>
          ) : filtered.map((wf, i) => {
            const stepIdx = statusSteps.indexOf(wf.status);
            const cfg = statusLabels[wf.status] || statusLabels.draft;
            return (
              <motion.div key={wf.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: i * 0.06 }}
                className="glass-card p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-4 gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className={cfg.badge}>{cfg.label}</span>
                      <span className="text-xs text-slate-500 capitalize">{wf.platform}</span>
                    </div>
                    <a href={wf.infringingUrl} target="_blank" rel="noopener noreferrer"
                      className="text-sm text-blue-400 hover:text-blue-300 transition-colors block max-w-xl truncate">
                      {wf.infringingUrl}
                    </a>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      onClick={() => setPreview(wf)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 transition-colors"
                      style={{ background: 'rgba(30,41,59,0.8)' }}>👁️ Preview</motion.button>
                    {wf.status === 'draft' && (
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        onClick={() => handleSend(wf)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-white"
                        style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)' }}>📤 Send DMCA</motion.button>
                    )}
                  </div>
                </div>

                {/* Progress Steps */}
                <div className="flex items-center gap-0 mb-4">
                  {statusSteps.map((step, idx) => (
                    <div key={step} className="flex items-center flex-1">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all ${idx <= stepIdx ? 'text-white' : 'text-slate-600'}`}
                        style={{ background: idx <= stepIdx ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : 'rgba(30,41,59,0.8)' }}>
                        {idx < stepIdx ? '✓' : idx + 1}
                      </div>
                      {idx < statusSteps.length - 1 && (
                        <div className="flex-1 h-0.5 mx-1 rounded-full transition-all"
                          style={{ background: idx < stepIdx ? 'linear-gradient(90deg, #3b82f6, #8b5cf6)' : 'rgba(30,41,59,0.8)' }} />
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex justify-between text-xs text-slate-500 mb-4">
                  {['Draft', 'Sent', 'Awaiting', 'Resolved'].map((l) => <span key={l}>{l}</span>)}
                </div>

                {/* Audit Log */}
                {wf.auditLog && wf.auditLog.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Audit Log</p>
                    <div className="space-y-1.5">
                      {wf.auditLog.slice(-3).map((entry, j) => {
                        const date = entry.timestamp?.toDate ? entry.timestamp.toDate() : new Date(entry.timestamp);
                        return (
                          <div key={j} className="flex items-start gap-2 text-xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                            <span className="text-slate-400 capitalize font-medium">{entry.action}</span>
                            {entry.notes && <span className="text-slate-600">· {entry.notes}</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {preview && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(2,8,23,0.9)', backdropFilter: 'blur(8px)' }}
            onClick={() => setPreview(null)}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-200">DMCA Notice Preview</h3>
                <button onClick={() => setPreview(null)} className="text-slate-400 hover:text-slate-200 text-xl">✕</button>
              </div>
              <pre className="text-xs text-slate-400 whitespace-pre-wrap leading-relaxed font-mono p-4 rounded-xl"
                style={{ background: 'rgba(30,41,59,0.5)' }}>
                {preview.noticeTemplate}
              </pre>
              <div className="flex gap-3 mt-4">
                <button onClick={() => { navigator.clipboard.writeText(preview.noticeTemplate); }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300"
                  style={{ background: 'rgba(30,41,59,0.8)' }}>📋 Copy</button>
                <button onClick={() => setPreview(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white ml-auto"
                  style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)' }}>Close</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { db } from '@/lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

const plans = [
  {
    name: 'Starter', price: 299, quota: 100, current: false,
    features: ['100 assets / month', 'Web + YouTube crawling', '24h crawl frequency', 'DMCA notice generator', 'Email support', '2 team seats'],
  },
  {
    name: 'Pro', price: 999, quota: 500, current: true,
    features: ['500 assets / month', 'All platforms crawled', '6h crawl frequency', 'Automated DMCA filing', 'Priority support', '10 team seats', 'Webhook integrations', 'Custom reports'],
  },
  {
    name: 'Enterprise', price: null, quota: -1, current: false,
    features: ['Unlimited assets', 'All platforms + custom', '1h crawl frequency', 'Legal team integration', 'Dedicated CSM', 'Unlimited seats', 'White-label portal', 'SLA guarantee', 'SSO / SAML'],
  },
];

const invoices = [
  { id: 'INV-2026-04', date: 'Apr 1, 2026', amount: 999, plan: 'Pro' },
  { id: 'INV-2026-03', date: 'Mar 1, 2026', amount: 999, plan: 'Pro' },
  { id: 'INV-2026-02', date: 'Feb 1, 2026', amount: 299, plan: 'Starter' },
  { id: 'INV-2026-01', date: 'Jan 1, 2026', amount: 299, plan: 'Starter' },
];

function UsageBar({ label, used, total, unit = '', color = '#3b82f6', delay = 0 }: {
  label: string; used: number; total: number; unit?: string; color?: string; delay?: number;
}) {
  const pct = total > 0 ? Math.round((used / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-slate-300">{label}</span>
        <span className="text-sm font-mono text-white">
          {used.toLocaleString()}{unit} <span className="text-slate-600">/ {total.toLocaleString()}{unit}</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-800 mb-1.5">
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay }}
          className="h-full rounded-full" style={{ background: color }} />
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-600">{pct}% used</span>
        <span className="text-xs text-slate-600">{Math.max(0, total - used).toLocaleString()}{unit} remaining</span>
      </div>
    </div>
  );
}

export default function BillingPage() {
  const [org, setOrg] = useState<any>(null);

  useEffect(() => {
    const s = localStorage.getItem('user');
    if (s) {
      const user = JSON.parse(s);
      if (user.orgId) {
        // Real-time listener for org usage
        const unsubscribe = onSnapshot(doc(db, 'organizations', user.orgId), (docSnap) => {
          if (docSnap.exists()) {
            setOrg(docSnap.data());
          }
        });
        return () => unsubscribe();
      }
    }
  }, []);

  const currentPlanName = org?.plan ? org.plan.charAt(0).toUpperCase() + org.plan.slice(1) : 'Pro';
  const currentPlan = plans.find(p => p.name === currentPlanName) || plans[1];
  const assetsUsed = org?.assetsUsed || 0;
  const assetQuota = org?.monthlyAssetQuota || currentPlan.quota;

  return (
    <div className="p-8 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-xl font-semibold text-white">Billing & Usage</h1>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <p className="text-xs text-slate-500">Live · Usage synced from Firestore</p>
        </div>
      </div>

      {/* ── Top section: Current Plan + Usage ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5 mb-8">
        {/* Current Plan */}
        <div className="rounded-xl border p-6 flex flex-col" style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
          <div className="flex items-start justify-between mb-5">
            <div>
              <p className="text-[11px] text-slate-600 uppercase tracking-wider font-medium mb-1">Current Plan</p>
              <h2 className="text-2xl font-bold text-white">{currentPlan.name}</h2>
            </div>
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />Active
            </span>
          </div>

          <div className="mb-5 pb-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-bold text-white">${currentPlan.price?.toLocaleString() || '0'}</span>
              <span className="text-slate-600 text-sm">/ month</span>
            </div>
            <p className="text-xs text-slate-600 mt-1">Billed monthly · Next charge May 1, 2026</p>
          </div>

          <div className="space-y-2.5 mb-6 flex-1">
            {currentPlan.features.map(f => (
              <div key={f} className="flex items-center gap-2.5 text-xs text-slate-400">
                <span className="text-emerald-500 flex-shrink-0">✓</span>
                <span>{f}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2 mt-auto">
            <button className="w-full py-2.5 rounded-lg text-sm font-medium text-white transition-opacity hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>Upgrade to Enterprise</button>
            <button className="w-full py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-300 transition-colors"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>Cancel plan</button>
          </div>
        </div>

        {/* Usage */}
        <div className="rounded-xl border p-6" style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-[11px] text-slate-600 uppercase tracking-wider font-medium mb-1">Monthly Usage</p>
              <h2 className="text-sm font-semibold text-white">April 2026</h2>
            </div>
            <span className="text-[11px] text-slate-600 border px-2.5 py-1 rounded-md"
              style={{ borderColor: 'rgba(255,255,255,0.06)' }}>Resets May 1</span>
          </div>

          <div className="space-y-7">
            <UsageBar label="Assets Protected" used={assetsUsed} total={assetQuota} color="#3b82f6" delay={0} />
            <UsageBar label="AI API Calls" used={assetsUsed * 2} total={assetQuota * 2} color="#8b5cf6" delay={0.1} />
            <UsageBar label="URLs Scanned" used={assetsUsed * 100} total={assetQuota * 100} color="#06b6d4" delay={0.2} />
          </div>

          <div className="mt-8 pt-6 border-t grid grid-cols-2 gap-4" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
            <div className="p-4 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
              <p className="text-xs text-slate-600 mb-1">Amount Due</p>
              <p className="text-lg font-bold text-white">${currentPlan.price?.toLocaleString() || '0'}.00</p>
              <p className="text-xs text-slate-600 mt-0.5">Due May 1, 2026</p>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
              <p className="text-xs text-slate-600 mb-1">Payment Method</p>
              <p className="text-sm font-medium text-white">•••• 4242</p>
              <p className="text-xs text-slate-600 mt-0.5">Visa · Exp 12/27</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Plan Comparison ────────────────────────────────────────────── */}
      <div className="mb-8">
        <p className="text-sm font-semibold text-slate-300 mb-4">All Plans</p>
        <div className="grid grid-cols-3 gap-4">
          {plans.map((plan, i) => {
            const isCurrent = plan.name === currentPlanName;
            return (
              <motion.div key={plan.name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="rounded-xl border p-5 flex flex-col relative"
                style={{
                  background: isCurrent ? 'rgba(37,99,235,0.06)' : '#0c1221',
                  borderColor: isCurrent ? 'rgba(37,99,235,0.3)' : 'rgba(255,255,255,0.06)',
                }}>
                {isCurrent && (
                  <span className="absolute -top-2.5 left-4 text-[10px] font-semibold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded-full">
                    Current plan
                  </span>
                )}
                <div className="mb-4">
                  <p className="text-sm font-semibold text-white mb-2">{plan.name}</p>
                  <div className="flex items-baseline gap-1">
                    {plan.price ? (
                      <><span className="text-2xl font-bold text-white">${plan.price.toLocaleString()}</span>
                      <span className="text-slate-600 text-xs">/ mo</span></>
                    ) : (
                      <span className="text-xl font-bold text-white">Custom</span>
                    )}
                  </div>
                </div>

                <div className="space-y-2 mb-5 flex-1">
                  {plan.features.map(f => (
                    <p key={f} className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="text-emerald-500 flex-shrink-0">✓</span>{f}
                    </p>
                  ))}
                </div>

                <button disabled={isCurrent}
                  className="w-full py-2 rounded-lg text-xs font-medium transition-all mt-auto"
                  style={isCurrent
                    ? { background: 'rgba(255,255,255,0.04)', color: '#475569', cursor: 'default' }
                    : { background: 'rgba(37,99,235,0.15)', color: '#60a5fa', border: '1px solid rgba(37,99,235,0.2)' }}>
                  {isCurrent ? 'Current plan' : plan.price ? `Upgrade to ${plan.name}` : 'Contact Sales'}
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* ── Invoice History ────────────────────────────────────────────── */}
      <div className="rounded-xl border overflow-hidden" style={{ background: '#0c1221', borderColor: 'rgba(255,255,255,0.06)' }}>
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
          <p className="text-sm font-semibold text-slate-200">Invoice History</p>
          <button className="text-xs text-blue-500 hover:text-blue-400 transition-colors">Download all</button>
        </div>

        <table className="w-full">
          <thead>
            <tr className="border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
              {['Invoice', 'Date', 'Plan', 'Amount', 'Status', ''].map(h => (
                <th key={h} className="px-6 py-3.5 text-left text-[11px] font-medium text-slate-600 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.03)' }}>
            {invoices.map((inv, i) => (
              <motion.tr key={inv.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                className="hover:bg-white/[0.02] transition-colors">
                <td className="px-6 py-4 text-xs font-mono text-slate-400">{inv.id}</td>
                <td className="px-6 py-4 text-xs text-slate-400">{inv.date}</td>
                <td className="px-6 py-4">
                  <span className="text-[11px] px-2.5 py-1 rounded-md text-slate-400"
                    style={{ background: 'rgba(255,255,255,0.05)' }}>{inv.plan}</span>
                </td>
                <td className="px-6 py-4 text-sm font-semibold text-white">${inv.amount.toLocaleString()}.00</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="text-xs text-emerald-400">Paid</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <button className="text-xs text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1">
                    ↓ PDF
                  </button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

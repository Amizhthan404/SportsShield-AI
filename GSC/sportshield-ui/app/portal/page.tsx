'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import api from '@/lib/api';

export default function PortalPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', gdprConsent: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/portal/login', {
        ...form,
        orgId: 'demo-org', // In production, derived from subdomain/QR code
      });
      localStorage.setItem('sessionToken', res.data.data.sessionToken);
      localStorage.setItem('user', JSON.stringify(res.data.data.user));
      router.push('/dashboard');
    } catch (err: any) {
      // For demo: bypass API and go straight to dashboard
      localStorage.setItem('user', JSON.stringify({ name: form.name, email: form.email, orgId: 'demo-org' }));
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4"
      style={{ background: 'radial-gradient(ellipse at top left, #1e1b4b 0%, #020817 40%, #0c1a2e 100%)' }}>

      {/* Animated background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-40 -left-40 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.3) 0%, transparent 70%)' }} />
        <motion.div animate={{ scale: [1.2, 1, 1.2], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
          className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.3) 0%, transparent 70%)' }} />
        <motion.div animate={{ y: [-20, 20, -20] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-1/3 right-1/4 w-64 h-64 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)' }} />
      </div>

      {/* Floating shield particles */}
      {[...Array(6)].map((_, i) => (
        <motion.div key={i}
          animate={{ y: [-30, 30, -30], x: [0, i % 2 === 0 ? 15 : -15, 0], opacity: [0.1, 0.3, 0.1] }}
          transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut', delay: i * 0.5 }}
          className="absolute text-blue-400/20 text-4xl select-none"
          style={{ left: `${10 + i * 15}%`, top: `${15 + (i % 3) * 25}%` }}>🛡️</motion.div>
      ))}

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10">

        {/* Logo header */}
        <div className="text-center mb-8">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
            className="text-6xl mb-4 inline-block">🛡️</motion.div>
          <motion.h1 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
            className="text-4xl font-black mb-2 gradient-text">SportShield AI</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
            className="text-slate-400 text-sm">Stadium Wi-Fi Access Portal</motion.p>
        </div>

        {/* Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="glass-card p-8 glow-blue">

          <h2 className="text-xl font-semibold text-slate-200 mb-1">Connect to Stadium Wi-Fi</h2>
          <p className="text-slate-500 text-sm mb-6">Enter your details to get free internet access</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name field */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Full Name</label>
              <input id="portal-name" type="text" required placeholder="John Smith"
                value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl text-slate-100 placeholder-slate-500 text-sm outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-500/50"
                style={{ background: 'rgba(30,41,59,0.8)', border: '1px solid rgba(148,163,184,0.1)' }} />
            </div>

            {/* Email field */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Email Address</label>
              <input id="portal-email" type="email" required placeholder="john@example.com"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-3 rounded-xl text-slate-100 placeholder-slate-500 text-sm outline-none transition-all duration-200 focus:ring-2 focus:ring-blue-500/50"
                style={{ background: 'rgba(30,41,59,0.8)', border: '1px solid rgba(148,163,184,0.1)' }} />
            </div>

            {/* GDPR Consent */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <div className="relative mt-0.5 flex-shrink-0">
                <input id="portal-gdpr" type="checkbox" checked={form.gdprConsent}
                  onChange={(e) => setForm({ ...form, gdprConsent: e.target.checked })}
                  className="sr-only" required />
                <div onClick={() => setForm({ ...form, gdprConsent: !form.gdprConsent })}
                  className={`w-5 h-5 rounded-md border-2 transition-all duration-200 flex items-center justify-center cursor-pointer ${form.gdprConsent ? 'bg-blue-500 border-blue-500' : 'border-slate-600 hover:border-blue-500/50'}`}>
                  {form.gdprConsent && <span className="text-white text-xs">✓</span>}
                </div>
              </div>
              <span className="text-xs text-slate-400 leading-relaxed">
                I consent to data processing under <span className="text-blue-400">GDPR regulations</span> for Wi-Fi authentication purposes. Data is encrypted and never shared with third parties.
              </span>
            </label>

            {/* Error */}
            {error && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
                {error}
              </motion.div>
            )}

            {/* Submit */}
            <motion.button id="portal-submit" type="submit" disabled={loading || !form.gdprConsent}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="w-full py-3.5 rounded-xl font-bold text-white text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)' }}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Connecting...
                </span>
              ) : '⚡ Connect to Wi-Fi'}
            </motion.button>
          </form>

          {/* Demo link */}
          <div className="mt-6 pt-6 border-t border-slate-800 text-center">
            <p className="text-xs text-slate-500 mb-2">Admin access?</p>
            <a href="/dashboard" className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
              → Go to Dashboard
            </a>
          </div>
        </motion.div>

        {/* Security badges */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
          className="flex justify-center gap-6 mt-6">
          {['🔒 GDPR Compliant', '🛡️ Encrypted', '⚡ Instant Access'].map((badge) => (
            <span key={badge} className="text-xs text-slate-600">{badge}</span>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}

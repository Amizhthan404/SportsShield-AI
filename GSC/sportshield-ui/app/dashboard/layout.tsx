'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

const ALL_NAV_ITEMS = [
  { href: '/dashboard', label: 'Command Center', icon: '⌘', exact: true, roles: ['owner', 'admin', 'analyst', 'viewer'] },
  { href: '/dashboard/assets', label: 'Asset Library', icon: '◈', roles: ['owner', 'admin', 'analyst', 'viewer'] },
  { href: '/dashboard/threats', label: 'Threat Log', icon: '◉', alert: true, roles: ['owner', 'admin', 'analyst', 'viewer'] },
  { href: '/dashboard/dmca', label: 'DMCA Workflows', icon: '⊡', roles: ['owner', 'admin', 'analyst', 'viewer'] },
  { href: '/dashboard/team', label: 'Team', icon: '◫', roles: ['owner', 'admin'] },
  { href: '/dashboard/billing', label: 'Billing', icon: '◳', roles: ['owner'] },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('user');
    if (!saved) { router.push('/portal'); return; }
    const parsed = JSON.parse(saved);
    // Default to 'owner' in demo mode if no role set
    if (!parsed.role) parsed.role = 'owner';
    setUser(parsed);
  }, [router]);

  if (!user) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#060b18' }}>
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 text-xs">Loading SportShield...</p>
      </div>
    </div>
  );

  const userRole = user.role || 'owner';
  const navItems = ALL_NAV_ITEMS.filter(item => item.roles.includes(userRole));

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#060b18' }}>

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 56 : 220 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
        className="flex-shrink-0 flex flex-col border-r overflow-hidden relative z-20"
        style={{ background: '#080d1a', borderColor: 'rgba(255,255,255,0.05)' }}>

        {/* Logo */}
        <div className="flex items-center gap-2.5 px-3.5 py-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-black"
            style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>S</div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                <p className="font-semibold text-white text-sm leading-none">SportShield</p>
                <p className="text-[10px] text-slate-600 mt-0.5">AI Protection</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link key={item.href} href={item.href}>
                <div className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md cursor-pointer transition-all duration-150 group relative ${active ? 'text-white' : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.03]'}`}
                  style={active ? { background: 'rgba(37,99,235,0.12)', color: '#60a5fa' } : {}}>
                  {active && <div className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full" style={{ background: '#3b82f6' }} />}
                  <span className={`text-xs flex-shrink-0 font-mono ${active ? 'text-blue-400' : 'text-slate-600 group-hover:text-slate-400'}`}>{item.icon}</span>
                  <AnimatePresence>
                    {!collapsed && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="flex items-center justify-between flex-1 min-w-0">
                        <span className="text-[13px] font-medium truncate">{item.label}</span>
                        {item.alert && (
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <div className="px-2 pb-2 border-t pt-2" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
          <button onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-slate-600 hover:text-slate-400 hover:bg-white/[0.03] transition-all text-xs">
            <span className="font-mono flex-shrink-0">{collapsed ? '→' : '←'}</span>
            <AnimatePresence>
              {!collapsed && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="text-[13px]">Collapse</motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>

        {/* User */}
        <div className="px-2 pb-3">
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-md" style={{ background: 'rgba(255,255,255,0.03)' }}>
            <div className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-bold"
              style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>
              {user.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <AnimatePresence>
              {!collapsed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-300 truncate leading-none">{user.name || 'User'}</p>
                  <p className="text-[10px] text-slate-600 truncate mt-0.5">{userRole}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.aside>

      {/* ── Main ────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Top bar */}
        <header className="flex-shrink-0 flex items-center justify-between px-6 h-12 border-b"
          style={{ background: '#080d1a', borderColor: 'rgba(255,255,255,0.05)' }}>

          <div className="flex items-center gap-3">
            {/* Breadcrumb */}
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span>sportshield.ai</span>
              <span>/</span>
              <span className="text-slate-300 capitalize">
                {pathname.split('/').filter(Boolean).slice(-1)[0]?.replace('-', ' ') || 'dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <svg className="w-3 h-3 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span className="text-slate-600">Search...</span>
              <span className="text-slate-700 text-[10px] border rounded px-1" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>⌘K</span>
            </div>

            {/* Live dot */}
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              <span>Live</span>
            </div>

            {/* Notification */}
            <button className="relative w-7 h-7 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full" />
            </button>
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto" style={{ background: '#060b18' }}>
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}

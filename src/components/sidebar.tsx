'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, FileText, ShieldAlert, BarChart3, Layers, ScanSearch, Building2, Plane, IndianRupee, Network, CalendarDays, MessageCircle, Menu, X, LogOut } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface SidebarProps {
  currentRole?: string;
  onRoleChange?: (role: string) => void;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function Sidebar(_props: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userEmail, setUserEmail] = useState('admin@easyvisa.com');
  const [userRole, setUserRole] = useState('ADMIN');

  useEffect(() => {
    const fetchSession = async () => {
      if (supabase) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session && session.user) {
          setUserEmail(session.user.email || 'admin@easyvisa.com');
          const savedRole = localStorage.getItem('vcms_sim_role') || 'admin';
          setUserRole(savedRole.replace('_', ' ').toUpperCase());
        }
      }
    };
    fetchSession();
  }, []);

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem('vcms_sim_role');
    window.location.href = '/login';
  };

  // Close drawer whenever route changes
  useEffect(() => {
    setTimeout(() => {
      setMobileOpen(false);
    }, 0);
  }, [pathname]);

  // Prevent body scroll when drawer open on mobile
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const links = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Lead CRM', href: '/crm', icon: Layers },
    { name: 'Applicants', href: '/applicants', icon: Users },
    { name: 'Visa Cases', href: '/cases', icon: FileText },
    { name: 'Telemetry', href: '/telemetry', icon: BarChart3 },
    { name: 'Calendar', href: '/calendar', icon: CalendarDays },
    { name: 'Messages', href: '/messages', icon: MessageCircle },
    { name: 'Revenue', href: '/revenue', icon: IndianRupee },
    { name: 'Agent Network', href: '/agents', icon: Network },
    { name: 'Travel & Refusals', href: '/travel-refusals', icon: Plane },
    { name: 'Deep Search',       href: '/deep-search',      icon: ScanSearch  },
    { name: 'Business Verify',   href: '/business-verify',  icon: Building2   },
  ];

  return (
    <>
      {/* Mobile top bar — visible <lg */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-canvas border-b border-hairline h-14 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-2 flex-col">
            <div className="flex-1 bg-m-blue-light"></div>
            <div className="flex-1 bg-m-blue-dark"></div>
            <div className="flex-1 bg-amber-500"></div>
          </div>
          <span className="font-display text-lg font-bold tracking-wider text-white uppercase">
            EASY VISA
          </span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          className="h-10 w-10 flex items-center justify-center border border-hairline text-white hover:bg-surface-card transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`bg-canvas border-r border-hairline text-body flex flex-col select-none
          fixed lg:sticky top-0 z-50 h-screen
          w-72 lg:w-64
          transition-transform duration-200 ease-out
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        {/* M Tricolor Stripe Divider at top of Sidebar */}
        <div className="m-stripe w-full"></div>

        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-hairline gap-3 justify-between">
          <div className="flex items-center gap-3">
            {/* Easy Visa brand mini-badge */}
            <div className="flex h-5 w-2 flex-col">
              <div className="flex-1 bg-m-blue-light"></div>
              <div className="flex-1 bg-m-blue-dark"></div>
              <div className="flex-1 bg-amber-500"></div>
            </div>
            <span className="font-display text-xl font-bold tracking-wider text-white uppercase">
              EASY VISA <span className="font-sans font-light text-muted text-xs tracking-normal normal-case">Internal</span>
            </span>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden h-9 w-9 flex items-center justify-center text-white hover:bg-surface-card transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {links.map((link) => {
            const isActive = pathname.startsWith(link.href);
            const Icon = link.icon;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-all duration-150 border-l-2 focus-ring-bmw min-h-[44px] ${
                  isActive
                    ? 'border-white bg-surface-card text-white'
                    : 'border-transparent text-muted hover:text-white hover:bg-surface-soft'
                }`}
                style={{ borderRadius: '0px' }}
              >
                <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-white' : 'text-muted'}`} />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Operator Identity (single persona) */}
        <div className="p-4 border-t border-hairline bg-surface-soft flex flex-col gap-3">
          <div>
            <div className="flex items-center gap-2 mb-2 text-[10px] font-bold text-muted uppercase tracking-widest">
              <ShieldAlert className="h-3.5 w-3.5 text-m-red" />
              <span>Operator Status</span>
            </div>
            <div className="w-full bg-surface-card border border-hairline text-white text-xs px-2.5 py-2 flex items-center justify-between font-mono">
              <span className="truncate max-w-[170px]" title={userEmail}>
                {userEmail.split('@')[0].toUpperCase()}
              </span>
              <span className="h-1.5 w-1.5 bg-emerald-500 animate-pulse shrink-0"></span>
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="w-full py-2 border border-hairline text-[8px] font-mono font-bold uppercase tracking-widest text-muted hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer bg-transparent"
            style={{ borderRadius: '0px' }}
          >
            <LogOut className="h-3 w-3 text-m-red" />
            <span>DISENGAGE ({userRole})</span>
          </button>
        </div>
      </aside>
    </>
  );
}

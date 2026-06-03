'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, FileText, Settings, ShieldAlert, Award } from 'lucide-react';

interface SidebarProps {
  currentRole?: string;
  onRoleChange?: (role: string) => void;
}

export default function Sidebar({ currentRole = 'visa_officer', onRoleChange }: SidebarProps) {
  const pathname = usePathname();

  const links = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Applicants', href: '/applicants', icon: Users },
    { name: 'Visa Cases', href: '/cases', icon: FileText },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 text-slate-100 flex flex-col h-screen sticky top-0">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-2">
        <Award className="h-6 w-6 text-indigo-400" />
        <span className="text-lg font-bold tracking-wider bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
          VisaFlow AI
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1">
        {links.map((link) => {
          const isActive = pathname.startsWith(link.href);
          const Icon = link.icon;
          return (
            <Link
              key={link.name}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              <Icon className="h-5 w-5" />
              {link.name}
            </Link>
          );
        })}
      </nav>

      {/* Role Switcher (Simulator control) */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <ShieldAlert className="h-3.5 w-3.5 text-indigo-400" />
          <span>Simulation Role</span>
        </div>
        <select
          value={currentRole}
          onChange={(e) => onRoleChange && onRoleChange(e.target.value)}
          className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
        >
          <option value="visa_officer">Visa Officer (Priya)</option>
          <option value="document_reviewer">Document Reviewer (Amit)</option>
          <option value="admin">Super Admin (Sarah)</option>
        </select>
        <div className="mt-2 text-[10px] text-slate-500 text-center">
          Active Role: <span className="font-semibold text-indigo-400">{currentRole.replace('_', ' ')}</span>
        </div>
      </div>
    </aside>
  );
}

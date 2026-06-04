'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Eye, EyeOff, Lock, Mail, Terminal, Fingerprint, ShieldAlert, Key } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setError(null);

    try {
      // 1. Sync credentials to Supabase via our custom API
      const syncRes = await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const syncData = await syncRes.json();
      if (!syncRes.ok) {
        throw new Error(syncData.error || 'Failed to sync credentials');
      }

      // 2. Perform the actual Supabase sign-in
      if (supabase) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (signInError) {
          throw new Error(signInError.message);
        }

        // Store role in local storage for backward compatibility with the existing CRM / Dashboard pages
        const role = syncData.user?.role || 'admin';
        localStorage.setItem('vcms_sim_role', role);
      } else {
        // Fallback if supabase is disabled/mocked
        localStorage.setItem('vcms_sim_role', email.toLowerCase().includes('admin') ? 'admin' : 'visa_officer');
      }

      setSuccess(true);
      
      // Smooth redirect
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1500);

    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Authentication failed';
      console.error(err);
      setError(errorMsg);
      setLoading(false);
    }
  };

  const applyPreset = (presetEmail: string, presetPass: string) => {
    setEmail(presetEmail);
    setPassword(presetPass);
    setError(null);
  };

  return (
    <div className="relative min-h-screen bg-canvas flex flex-col justify-center items-center p-4 overflow-hidden select-none font-sans">
      
      {/* 1. Neon ambient backlights */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-m-blue-dark/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 left-1/3 w-[350px] h-[350px] bg-m-red/5 rounded-full blur-[100px] pointer-events-none"></div>

      {/* 2. Custom SVG Tech Grid overlay */}
      <div className="absolute inset-0 opacity-15 pointer-events-none bg-[linear-gradient(to_right,#3c3c3c_1px,transparent_1px),linear-gradient(to_bottom,#3c3c3c_1px,transparent_1px)] bg-[size:40px_40px]"></div>

      {/* 3. Login Box Container */}
      <div className="relative w-full max-w-md bg-surface-soft/40 backdrop-blur-md border border-hairline/80 shadow-2xl flex flex-col z-10 animate-in fade-in zoom-in-95 duration-300">
        
        {/* Tricolor Sport Stripe */}
        <div className="m-stripe w-full flex-shrink-0"></div>

        {/* Top Header */}
        <div className="px-8 pt-8 pb-6 border-b border-hairline bg-surface-soft flex items-center justify-between">
          <div>
            <span className="label-machined text-[9px] text-m-blue-light tracking-widest block mb-1">SECURITY ACCESS GATEWAY</span>
            <h1 className="text-2xl font-display font-bold text-white uppercase tracking-tight leading-none">
              EASY VISA GATEWAY
            </h1>
          </div>
          
          <div className="flex h-6 w-3 flex-col shrink-0">
            <div className="flex-1 bg-m-blue-light"></div>
            <div className="flex-1 bg-m-blue-dark"></div>
            <div className="flex-1 bg-amber-500"></div>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-8">
          
          {/* Status Message Display */}
          {error && (
            <div className="mb-6 p-4 border border-m-red/35 bg-m-red/5 text-m-red text-xs uppercase tracking-wide font-mono flex items-start gap-2.5 animate-in slide-in-from-top-1 duration-150">
              <ShieldAlert className="h-4.5 w-4.5 shrink-0" />
              <div>
                <span className="font-bold block mb-0.5">ACCESS REJECTED:</span>
                <span className="text-[10px] text-body-strong leading-normal normal-case">{error}</span>
              </div>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 border border-emerald-500/35 bg-emerald-500/5 text-emerald-400 text-xs uppercase tracking-wide font-mono flex items-center gap-2.5 animate-in slide-in-from-top-1 duration-150">
              <Fingerprint className="h-4.5 w-4.5 animate-pulse text-emerald-400" />
              <div>
                <span className="font-bold block">ACCESS GRANTED</span>
                <span className="text-[10px] text-muted normal-case block">Decrypting security modules...</span>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-[9px] font-bold text-muted uppercase tracking-widest font-mono">
                OPERATOR IDENTITY (EMAIL)
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  type="email"
                  required
                  placeholder="e.g. admin@easyvisa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading || success}
                  className="w-full bg-surface-card border border-hairline pl-10 pr-4 py-3 text-xs text-white placeholder-muted focus:outline-none focus:border-white focus-ring-bmw font-mono transition-colors duration-150"
                  style={{ borderRadius: '0px' }}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="block text-[9px] font-bold text-muted uppercase tracking-widest font-mono">
                DECRYPTOR KEY (PASSWORD)
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading || success}
                  className="w-full bg-surface-card border border-hairline pl-10 pr-12 py-3 text-xs text-white placeholder-muted focus:outline-none focus:border-white focus-ring-bmw font-mono transition-colors duration-150"
                  style={{ borderRadius: '0px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Action Button */}
            <button
              type="submit"
              disabled={loading || success}
              className={`w-full py-4 border border-white text-xs font-bold uppercase tracking-widest transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer ${
                loading || success
                  ? 'bg-transparent text-muted border-hairline cursor-not-allowed'
                  : 'bg-white text-black hover:bg-transparent hover:text-white hover:shadow-lg hover:shadow-white/5'
              }`}
              style={{ borderRadius: '0px' }}
            >
              <Terminal className={`h-4.5 w-4.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'SYNCHRONIZING...' : success ? 'INITIATING...' : 'ACCESS PIPELINE'}</span>
            </button>
          </form>

          {/* Quick Access Credentials Panel */}
          <div className="mt-8 pt-6 border-t border-hairline/50">
            <span className="block text-[8px] font-bold text-muted uppercase tracking-widest mb-3 font-mono text-center">
              QUICK ACCESS PRESETS
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => applyPreset('admin@easyvisa.com', 'admin123')}
                className="p-2 border border-hairline/60 bg-surface-soft/40 hover:bg-surface-soft hover:border-white hover:text-white text-left transition-all duration-150 cursor-pointer font-mono"
                style={{ borderRadius: '0px' }}
              >
                <div className="flex items-center gap-1.5 text-[8.5px] font-bold uppercase tracking-wider text-m-blue-light">
                  <ShieldAlert className="h-3 w-3 shrink-0" />
                  <span>Admin User</span>
                </div>
                <div className="text-[7.5px] text-muted uppercase truncate mt-0.5">admin@easyvisa.com</div>
              </button>

              <button
                type="button"
                onClick={() => applyPreset('officer@easyvisa.com', 'officer123')}
                className="p-2 border border-hairline/60 bg-surface-soft/40 hover:bg-surface-soft hover:border-white hover:text-white text-left transition-all duration-150 cursor-pointer font-mono"
                style={{ borderRadius: '0px' }}
              >
                <div className="flex items-center gap-1.5 text-[8.5px] font-bold uppercase tracking-wider text-m-red">
                  <Key className="h-3 w-3 shrink-0" />
                  <span>Visa Officer</span>
                </div>
                <div className="text-[7.5px] text-muted uppercase truncate mt-0.5">officer@easyvisa.com</div>
              </button>
            </div>
          </div>

        </div>
        
        {/* Footer detail */}
        <div className="px-8 py-3 bg-surface-soft border-t border-hairline text-center text-[8.5px] font-mono text-muted uppercase tracking-wider">
          EASY VISA SECURE ENVIRONMENT · SYSTEM VERSION 3.0
        </div>

      </div>

      {/* Easy Visa styled bottom accents */}
      <div className="absolute bottom-8 text-[9px] font-mono text-muted/30 uppercase tracking-widest text-center">
        VERIFYING CLIENT SECURITY PROTOCOLS AND ENFORCING DATA ISOLATION
      </div>
      
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import { Clock, AlertTriangle, UserCheck, Shield } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ReviewTimeItem {
  label: string;
  value: number;
  color: string;
  unit: string;
}

interface FailureRateItem {
  label: string;
  rate: number;
  color: string;
}

interface OfficerLoadItem {
  name: string;
  load: number;
  max: number;
  role: string;
  color: string;
}

export default function TelemetryDashboard() {
  const [role, setRole] = useState('visa_officer');
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    avgReviewSpeed: '12.4',
    failureRate: '14.8',
    processedToday: 42,
    aiScrapRate: '98.6'
  });
  const [reviewTimeData, setReviewTimeData] = useState<ReviewTimeItem[]>([]);
  const [failureRateData, setFailureRateData] = useState<FailureRateItem[]>([]);
  const [officerLoadData, setOfficerLoadData] = useState<OfficerLoadItem[]>([]);

  useEffect(() => {
    const checkSession = async () => {
      if (supabase) {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          window.location.href = '/login';
          return;
        }
      }
      
      const savedRole = localStorage.getItem('vcms_sim_role');
      if (savedRole) setRole(savedRole);

      try {
        const res = await fetch('/api/telemetry');
        const data = await res.json();
        if (data.metrics) setMetrics(data.metrics);
        if (data.reviewTimeData) setReviewTimeData(data.reviewTimeData);
        if (data.failureRateData) setFailureRateData(data.failureRateData);
        if (data.officerLoadData) setOfficerLoadData(data.officerLoadData);
      } catch (err) {
        console.error('Failed to load telemetry:', err);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  const handleRoleChange = (newRole: string) => {
    setRole(newRole);
    localStorage.setItem('vcms_sim_role', newRole);
  };

  if (loading) {
    return (
      <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
        <Sidebar currentRole={role} onRoleChange={handleRoleChange} />
        <div className="flex-1 flex flex-col h-screen justify-center items-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-6 w-6 border-2 border-t-m-blue-light border-hairline rounded-full animate-spin"></div>
            <span className="text-[10px] font-mono text-muted uppercase tracking-widest animate-pulse">
              SYNCING OPERATIONS TELEMETRY...
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex bg-canvas min-h-screen text-body font-sans select-none">
      <Sidebar currentRole={role} onRoleChange={handleRoleChange} />

      <div className="flex-1 flex flex-col h-screen overflow-y-auto">
        {/* Full-bleed abstract digital banner header */}
        <div className="relative w-full h-40 bg-surface-soft/60 overflow-hidden flex-shrink-0 flex items-center justify-between px-8 border-b border-hairline/60">
          {/* Custom tech pattern instead of racetrack */}
          <div className="absolute inset-0 opacity-[0.08] bg-[radial-gradient(#3c3c3c_1px,transparent_1px)] [background-size:20px_20px]"></div>
          <div className="absolute top-0 right-0 w-[400px] h-full bg-gradient-to-l from-m-blue-dark/5 to-transparent blur-md"></div>
          {/* Overlay gradient for text legibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-canvas via-canvas/60 to-transparent"></div>

          <div className="relative z-10 space-y-1">
            <span className="text-[10px] text-m-blue-light font-bold uppercase tracking-widest font-display block">EASY VISA GLOBAL</span>
            <h1 className="text-lg md:text-xl font-display font-bold text-white uppercase tracking-wider leading-none">
              TELEMETRY & ANALYTICS
            </h1>
            <p className="text-[10px] text-muted uppercase tracking-wide font-light max-w-md mt-1">
              Real-time pipeline statistics, compliance rejection ratios, and team workloads.
            </p>
          </div>

          <div className="relative z-10 flex h-4 w-10 flex-col opacity-60">
            <div className="flex-1 bg-m-blue-light"></div>
            <div className="flex-1 bg-m-blue-dark"></div>
            <div className="flex-1 bg-m-red"></div>
          </div>
        </div>

        {/* Brand Stripe Divider */}
        <div className="m-stripe w-full flex-shrink-0"></div>

        {/* Main Stats Panel */}
        <div className="p-8 space-y-8 max-w-6xl w-full mx-auto">
          {/* Flat Grid KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* KPI 1 */}
            <div className="bg-surface-card border border-hairline p-5 space-y-2" style={{ borderRadius: '0px' }}>
              <div className="flex justify-between items-center text-muted">
                <span className="text-[9px] font-bold uppercase tracking-widest">AVG REVIEW SPEED</span>
                <Clock className="h-4 w-4 text-m-blue-light" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-mono font-bold text-white">{metrics.avgReviewSpeed}</span>
                <span className="text-[10px] text-muted font-bold">MIN / FILE</span>
              </div>
              <div className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">
                ↓ 12% FROM LAST WEEK
              </div>
            </div>

            {/* KPI 2 */}
            <div className="bg-surface-card border border-hairline p-5 space-y-2" style={{ borderRadius: '0px' }}>
              <div className="flex justify-between items-center text-muted">
                <span className="text-[9px] font-bold uppercase tracking-widest">FAILURE RATE</span>
                <AlertTriangle className="h-4 w-4 text-m-red" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-mono font-bold text-white">{metrics.failureRate}</span>
                <span className="text-[10px] text-muted font-bold">% TOTAL</span>
              </div>
              <div className="text-[9px] text-m-red font-bold uppercase tracking-wider">
                ↑ 1.4% COMPLIANCE REJECTS
              </div>
            </div>

            {/* KPI 3 */}
            <div className="bg-surface-card border border-hairline p-5 space-y-2" style={{ borderRadius: '0px' }}>
              <div className="flex justify-between items-center text-muted">
                <span className="text-[9px] font-bold uppercase tracking-widest">PROCESSED TODAY</span>
                <UserCheck className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-mono font-bold text-white">{metrics.processedToday}</span>
                <span className="text-[10px] text-muted font-bold">APPLICANTS</span>
              </div>
              <div className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">
                100% DISPATCH RATE
              </div>
            </div>

            {/* KPI 4 */}
            <div className="bg-surface-card border border-hairline p-5 space-y-2" style={{ borderRadius: '0px' }}>
              <div className="flex justify-between items-center text-muted">
                <span className="text-[9px] font-bold uppercase tracking-widest">AI SCRAP RATE</span>
                <Shield className="h-4 w-4 text-white" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-mono font-bold text-white">{metrics.aiScrapRate}</span>
                <span className="text-[10px] text-muted font-bold">% OCR CONF</span>
              </div>
              <div className="text-[9px] text-muted font-bold uppercase tracking-wider">
                0.2% MANUAL OVERRIDES
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Chart 1: Average Review Time by Doc Type */}
            <div className="bg-surface-card border border-hairline p-6 space-y-4" style={{ borderRadius: '0px' }}>
              <div>
                <h3 className="text-xs font-bold uppercase text-white tracking-wider font-display">
                  Average Document Review Time
                </h3>
                <span className="text-[9px] text-muted uppercase font-mono tracking-tight mt-0.5 block">
                  BREAKDOWN IN MINUTES PER FIELD VERIFICATION
                </span>
              </div>
              
              <div className="space-y-4 pt-2">
                {reviewTimeData.map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-muted">{item.label}</span>
                      <span className="text-white font-mono">{item.value} {item.unit}</span>
                    </div>
                    {/* Flat CSS Bar Chart */}
                    <div className="h-2 bg-surface-soft border border-hairline">
                      <div
                        className={`h-full ${item.color}`}
                        style={{ width: `${(item.value / 25) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chart 2: Failure Rates by Country */}
            <div className="bg-surface-card border border-hairline p-6 space-y-4" style={{ borderRadius: '0px' }}>
              <div>
                <h3 className="text-xs font-bold uppercase text-white tracking-wider font-display">
                  Checklist Rejection Ratios
                </h3>
                <span className="text-[9px] text-muted uppercase font-mono tracking-tight mt-0.5 block">
                  AI & MANUAL FAILURE RATING BY EMBASSY DESTINATION
                </span>
              </div>

              <div className="space-y-4 pt-2">
                {failureRateData.map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-muted">{item.label}</span>
                      <span className="text-white font-mono">{item.rate}%</span>
                    </div>
                    {/* Flat CSS Bar Chart */}
                    <div className="h-2 bg-surface-soft border border-hairline">
                      <div
                        className={`h-full ${item.color}`}
                        style={{ width: `${item.rate}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Officer workloads section */}
          <div className="bg-surface-card border border-hairline p-6 space-y-4" style={{ borderRadius: '0px' }}>
            <div>
              <h3 className="text-xs font-bold uppercase text-white tracking-wider font-display">
                Officer File Workloads
              </h3>
              <span className="text-[9px] text-muted uppercase font-mono tracking-tight mt-0.5 block">
                CURRENT CASE FILE ASSIGNMENTS VS CAPACITY RATIO
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              {officerLoadData.map((officer) => {
                const percentage = (officer.load / officer.max) * 100;
                return (
                  <div key={officer.name} className="border border-hairline p-4 space-y-3 bg-surface-soft/60" style={{ borderRadius: '0px' }}>
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wide">{officer.name}</h4>
                        <span className="text-[8px] text-muted uppercase block font-bold mt-0.5">{officer.role}</span>
                      </div>
                      <span className="text-[10px] font-mono text-white font-bold">
                        {officer.load}/{officer.max} FILES
                      </span>
                    </div>

                    {/* Progress indicator */}
                    <div className="space-y-1">
                      <div className="h-1.5 bg-canvas border border-hairline">
                        <div
                          className={`h-full ${officer.color}`}
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-[8px] font-bold tracking-tight text-muted uppercase">
                        <span>CAPACITY LOAD</span>
                        <span className="text-white font-mono">{percentage.toFixed(0)}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

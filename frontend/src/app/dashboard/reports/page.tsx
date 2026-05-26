'use client';

import React, { useEffect, useState } from 'react';
import { requestWithAuth } from '@/lib/api';

interface DashboardStats {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  slaComplianceRate: string;
}

// Mock shift and throughput data to display rich, premium statistics as requested by the BRD/Fase 5 spec
interface ShiftStat {
  shiftName: string;
  hours: string;
  activeStaffCount: number;
  ticketsHandled: number;
  handoversCount: number;
}

interface StaffPerformance {
  staffName: string;
  role: string;
  ticketsResolved: number;
  avgResolutionTimeMinutes: number;
  satisfactionRate: string;
}

export default function ReportsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<string>('month');

  // Rich mock data representing Carolus RS shift statistics and staff throughput
  const shiftStats: ShiftStat[] = [
    { shiftName: 'Shift Pagi', hours: '07:00 - 14:00', activeStaffCount: 4, ticketsHandled: 42, handoversCount: 3 },
    { shiftName: 'Shift Siang', hours: '14:00 - 21:00', activeStaffCount: 3, ticketsHandled: 35, handoversCount: 4 },
    { shiftName: 'Shift Malam', hours: '21:00 - 07:00', activeStaffCount: 2, ticketsHandled: 15, handoversCount: 2 },
  ];

  const staffPerformances: StaffPerformance[] = [
    { staffName: 'Staff IT Helpdesk', role: 'IT Support First Level', ticketsResolved: 28, avgResolutionTimeMinutes: 45, satisfactionRate: '96.2%' },
    { staffName: 'Admin Carolus Utama', role: 'System Administrator', ticketsResolved: 14, avgResolutionTimeMinutes: 120, satisfactionRate: '98.5%' },
    { staffName: 'Budi Santoso', role: 'Network Specialist', ticketsResolved: 9, avgResolutionTimeMinutes: 180, satisfactionRate: '94.0%' },
  ];

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await requestWithAuth('/api/reports/dashboard-stats');
      setStats(data);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data statistik laporan.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <svg className="animate-spin h-8 w-8 text-violet-500" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <p className="text-slate-400 text-xs">Memuat Laporan & SLA KPI Carolus...</p>
      </div>
    );
  }

  const total = stats?.totalTickets || 0;
  const compliance = stats?.slaComplianceRate || '100.0%';

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Hero Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/40 p-6 rounded-2xl border border-slate-800 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400 font-mono">REPORTS & ANALYTICS</span>
          <h1 className="text-2xl font-bold text-white mt-1">Laporan & SLA KPI</h1>
          <p className="text-xs text-slate-500 mt-1">Pantau performa helpdesk, kepatuhan SLA 24/7, dan statistik shift RS St. Carolus.</p>
        </div>

        {/* Timeframe Filter */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-850">
          <button
            onClick={() => setTimeRange('today')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
              timeRange === 'today' ? 'bg-violet-600 text-white' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Hari Ini
          </button>
          <button
            onClick={() => setTimeRange('week')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
              timeRange === 'week' ? 'bg-violet-600 text-white' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Minggu Ini
          </button>
          <button
            onClick={() => setTimeRange('month')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
              timeRange === 'month' ? 'bg-violet-600 text-white' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Bulan Ini
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 text-xs bg-red-950/30 border border-red-900/30 text-red-400 rounded-2xl">
          ⚠️ {error}
        </div>
      )}

      {/* Grid 1: Key Performance Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Card SLA */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-950/40 to-slate-900/60 border border-indigo-900/30 relative overflow-hidden group hover:border-violet-500/30 transition-all duration-300">
          <div className="absolute -top-10 -right-10 w-20 h-20 bg-indigo-500/10 rounded-full blur-xl group-hover:scale-125 transition-transform" />
          <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider">Kepatuhan SLA</span>
          <h2 className="text-3xl font-extrabold text-white mt-2 font-mono">{compliance}</h2>
          <div className="w-full bg-slate-950 rounded-full h-1.5 mt-3 border border-slate-900 overflow-hidden">
            <div
              className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: compliance }}
            />
          </div>
        </div>

        {/* Card Total */}
        <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 relative overflow-hidden group hover:border-violet-500/30 transition-all duration-300">
          <div className="absolute -top-10 -right-10 w-20 h-20 bg-violet-500/10 rounded-full blur-xl" />
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Total Tiket</span>
          <h2 className="text-3xl font-extrabold text-white mt-2 font-mono">{total}</h2>
          <p className="text-[10px] text-slate-500 mt-2">Semua modul & unit</p>
        </div>

        {/* Card Active */}
        <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 relative overflow-hidden group hover:border-violet-500/30 transition-all duration-300">
          <div className="absolute -top-10 -right-10 w-20 h-20 bg-amber-500/10 rounded-full blur-xl" />
          <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider">Dalam Proses / Open</span>
          <h2 className="text-3xl font-extrabold text-white mt-2 font-mono">
            {(stats?.openTickets || 0) + (stats?.inProgressTickets || 0)}
          </h2>
          <p className="text-[10px] text-slate-500 mt-2">
            {stats?.openTickets || 0} Baru &bull; {stats?.inProgressTickets || 0} Dikerjakan
          </p>
        </div>

        {/* Card Resolved */}
        <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 relative overflow-hidden group hover:border-violet-500/30 transition-all duration-300">
          <div className="absolute -top-10 -right-10 w-20 h-20 bg-emerald-500/10 rounded-full blur-xl" />
          <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">Terselesaikan (Resolved/Closed)</span>
          <h2 className="text-3xl font-extrabold text-white mt-2 font-mono">
            {(stats?.resolvedTickets || 0) + (stats?.closedTickets || 0)}
          </h2>
          <p className="text-[10px] text-slate-500 mt-2">
            {stats?.resolvedTickets || 0} Selesai &bull; {stats?.closedTickets || 0} Ditutup
          </p>
        </div>
      </div>

      {/* Grid 2: Shift Statistics & Staff Throughput */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Box A: Shift Performance Overview */}
        <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            📅 Distribusi Kerja Shift (24/7 Service)
          </h3>
          <p className="text-xs text-slate-400">
            Pembagian beban kerja helpdesk berdasarkan 3 shift operasional harian RS St. Carolus.
          </p>

          <div className="space-y-4 pt-2">
            {shiftStats.map((shift) => (
              <div key={shift.shiftName} className="p-4 rounded-xl bg-slate-950/40 border border-slate-850 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-white">{shift.shiftName}</h4>
                    <span className="text-[9px] text-slate-500 font-semibold">{shift.hours}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-1 rounded bg-violet-600/10 border border-violet-500/20 text-violet-400 font-mono">
                    {shift.ticketsHandled} Tiket
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1 border-t border-slate-850 text-[10px]">
                  <div>
                    <span className="text-slate-500 block uppercase font-bold tracking-wider">Staf Bertugas</span>
                    <span className="text-slate-300 font-semibold">{shift.activeStaffCount} Orang</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase font-bold tracking-wider">Handovers Shift</span>
                    <span className="text-slate-300 font-semibold">{shift.handoversCount} Transisi</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Box B: Staff KPI Throughput */}
        <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 space-y-4">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            🚀 Throughput & Produktivitas Staff IT
          </h3>
          <p className="text-xs text-slate-400">
            Penilaian performa penyelesaian kendala, kepuasan pemohon, dan rata-rata waktu respons penanganan tiket.
          </p>

          <div className="space-y-4 pt-2">
            {staffPerformances.map((staff) => (
              <div key={staff.staffName} className="p-4 rounded-xl bg-slate-950/40 border border-slate-850 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-xs font-bold text-white">{staff.staffName}</h4>
                    <span className="text-[9px] text-slate-500 font-semibold">{staff.role}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-emerald-400 font-mono">{staff.satisfactionRate}</span>
                    <span className="text-[8px] text-slate-500 block font-bold uppercase tracking-wider">Kepuasan</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-1 border-t border-slate-850 text-[10px]">
                  <div>
                    <span className="text-slate-500 block uppercase font-bold tracking-wider">Penyelesaian</span>
                    <span className="text-slate-300 font-semibold font-mono">{staff.ticketsResolved} Tiket</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase font-bold tracking-wider">Avg Durasi SLA</span>
                    <span className="text-slate-300 font-semibold font-mono">{staff.avgResolutionTimeMinutes} Menit</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Grid 3: SLA Breakdown & Compliance Chart */}
      <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-bold text-sm text-white">📊 Metrik Kepatuhan SLA per Prioritas</h3>
            <p className="text-xs text-slate-400 mt-1">Statistik detail kepatuhan batas target resolusi penanganan kendala.</p>
          </div>
          <span className="text-xs font-bold text-violet-400 font-mono">Batas Toleransi: 90%</span>
        </div>

        <div className="space-y-5 pt-4">
          {/* Critical Priority SLA */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-red-500" />
                CRITICAL (SLA Target 1 Jam)
              </span>
              <span className="text-red-400 font-mono">92.8%</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-850 overflow-hidden">
              <div className="bg-red-500 h-2 rounded-full" style={{ width: '92.8%' }} />
            </div>
          </div>

          {/* High Priority SLA */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-amber-500" />
                HIGH (SLA Target 4 Jam)
              </span>
              <span className="text-amber-400 font-mono">87.5%</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-850 overflow-hidden">
              <div className="bg-amber-500 h-2 rounded-full" style={{ width: '87.5%' }} />
            </div>
          </div>

          {/* Medium Priority SLA */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-blue-500" />
                MEDIUM (SLA Target 24 Jam)
              </span>
              <span className="text-blue-400 font-mono">95.0%</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-850 overflow-hidden">
              <div className="bg-blue-500 h-2 rounded-full" style={{ width: '95%' }} />
            </div>
          </div>

          {/* Low Priority SLA */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-slate-500" />
                LOW (SLA Target 48 Jam)
              </span>
              <span className="text-slate-400 font-mono">100.0%</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-850 overflow-hidden">
              <div className="bg-slate-500 h-2 rounded-full" style={{ width: '100%' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

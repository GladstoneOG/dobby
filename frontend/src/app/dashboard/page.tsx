'use client';

import React, { useEffect, useState } from 'react';
import { UserResponse } from '@/lib/api';

export default function DashboardPage() {
  const [user, setUser] = useState<UserResponse | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Welcome Card */}
      <div className="p-8 rounded-2xl bg-gradient-to-r from-violet-900/40 via-indigo-900/30 to-slate-900 border border-violet-800/20 relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 w-80 h-80 rounded-full bg-violet-600/5 blur-[80px]" />
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          Selamat Datang, {user ? user.fullName : 'Pengguna'}!
        </h1>
        <p className="text-slate-400 mt-2 text-sm max-w-2xl">
          Sistem ticketing Carolus siap membantu Anda mengajukan, memproses, dan memantau permintaan layanan IT dan non-IT secara terpusat, cepat, dan transparan.
        </p>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* KPI 1 */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
          <div className="flex justify-between items-start mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Tiket Baru</span>
            <div className="p-2 rounded-lg bg-violet-500/10 text-violet-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p className="text-3xl font-bold text-white">12</p>
          <span className="text-[10px] text-emerald-400 font-semibold mt-1 block">▲ +4 jam ini</span>
        </div>

        {/* KPI 2 */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
          <div className="flex justify-between items-start mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Dalam Proses</span>
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p className="text-3xl font-bold text-white">28</p>
          <span className="text-[10px] text-slate-500 mt-1 block">Aktif dikerjakan</span>
        </div>

        {/* KPI 3 */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
          <div className="flex justify-between items-start mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">SLA Compliance</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p className="text-3xl font-bold text-white">96.4%</p>
          <span className="text-[10px] text-emerald-400 font-semibold mt-1 block">Sesuai target SLA</span>
        </div>

        {/* KPI 4 */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-md">
          <div className="flex justify-between items-start mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Handover Tertunda</span>
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </div>
          </div>
          <p className="text-3xl font-bold text-white">3</p>
          <span className="text-[10px] text-rose-400 font-semibold mt-1 block">Perlu dikonfirmasi</span>
        </div>
      </div>

      {/* Info Blocks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
        <div className="p-6 rounded-2xl bg-slate-900/30 border border-slate-850">
          <h3 className="font-bold text-base text-white mb-4">Informasi Jam Kerja & SLA</h3>
          <ul className="space-y-3 text-sm text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-violet-400">✓</span>
              <span>Jam kerja normal: <strong>Senin - Jumat (08:00 - 17:00)</strong>. Tiket non-kritis akan dijeda penghitungan SLA di luar jam kerja.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-violet-400">✓</span>
              <span>Penanganan kritis/urgent akan diproses <strong>24/7</strong> oleh shift jaga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-violet-400">✓</span>
              <span>Hubungi supervisor jaga jika ada eskalasi mendesak di luar SLA target.</span>
            </li>
          </ul>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/30 border border-slate-850">
          <h3 className="font-bold text-base text-white mb-4">Akses & Hak Istimewa</h3>
          <p className="text-sm text-slate-400 leading-relaxed mb-4">
            Akses halaman Anda dikendalikan oleh sistem **Dynamic RBAC**. Rute API dan visibilitas sidebar dikonfigurasi runtime oleh administrator tanpa kompilasi ulang kode program.
          </p>
          <div className="flex gap-2">
            {user?.roles.map((role) => (
              <span key={role} className="px-3 py-1 rounded-lg bg-violet-600/10 border border-violet-500/20 text-xs font-semibold text-violet-400 uppercase">
                {role}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

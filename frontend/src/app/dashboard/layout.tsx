'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { requestWithAuth, UserResponse } from '@/lib/api';

interface Menu {
  menuId: string;
  menuName: string;
  menuCode: string;
  menuUrl: string;
  icon?: string;
}

interface Handover {
  handoverId: string;
  taskId: string;
  taskTitle: string;
  fromUserName: string;
  targetShiftName: string;
  handoverNote: string;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingHandovers, setPendingHandovers] = useState<Handover[]>([]);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/login');
      return;
    }
    setUser(JSON.parse(storedUser));

    // Fetch dynamic menus
    requestWithAuth('/api/menus/me')
      .then((data) => {
        setMenus(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });

    // Check for pending shift handovers
    checkPendingHandovers();
  }, [router]);

  const checkPendingHandovers = () => {
    requestWithAuth('/api/tasks/handover/pending')
      .then((data) => {
        setPendingHandovers(data);
      })
      .catch((err) => {
        console.error('Failed to load pending handovers', err);
      });
  };

  const handleAcceptHandover = async (handoverId: string) => {
    try {
      await requestWithAuth(`/api/tasks/handover/${handoverId}/accept`, {
        method: 'PUT'
      });
      alert('Handover tugas berhasil diterima! Kepemilikan tugas telah dialihkan ke Anda.');
      checkPendingHandovers();
    } catch (err: any) {
      alert('Gagal menerima handover: ' + err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    router.push('/login');
  };

  const renderIcon = (code: string) => {
    switch (code) {
      case 'DASHBOARD':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        );
      case 'TICKETS':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
          </svg>
        );
      case 'USERS':
      case 'USER_MANAGEMENT':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        );
      case 'RBAC':
      case 'ROLE_MANAGEMENT':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        );
      case 'REPORTS':
      case 'SLA_KPI':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        );
      default:
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100">
        <div className="flex flex-col items-center gap-4">
          <svg className="animate-spin h-10 w-10 text-violet-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-slate-400 text-sm tracking-wide">Memuat Sistem Carolus...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100 font-sans">
      {/* 1. SIDEBAR */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between p-6">
        <div>
          {/* Logo Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-violet-500/10">
              SC
            </div>
            <div>
              <h2 className="font-bold text-sm leading-tight text-white">Carolus Helpdesk</h2>
              <span className="text-[10px] text-slate-500 tracking-wider uppercase font-semibold">Ticketing & RBAC</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {menus.map((menu) => {
              const isActive = pathname === menu.menuUrl;
              return (
                <Link
                  key={menu.menuId}
                  href={menu.menuUrl || '#'}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-violet-600/15 text-violet-400 border border-violet-500/20'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {renderIcon(menu.menuCode)}
                  {menu.menuName}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout */}
        <div className="border-t border-slate-800 pt-6">
          {user && (
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-slate-300 uppercase">
                {user.fullName.substring(0, 2)}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-slate-200 truncate">{user.fullName}</p>
                <p className="text-[10px] text-slate-500 truncate">{user.roles.join(', ')}</p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-800 hover:bg-red-950/20 hover:text-red-400 hover:border-red-900/30 text-xs font-semibold text-slate-400 transition-all duration-200"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Keluar Sistem
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-h-screen overflow-y-auto">
        {/* Header Bar */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/40 backdrop-blur-md px-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Sistem Helpdesk RS</span>
            <span className="text-xs text-slate-700">/</span>
            <span className="text-xs text-slate-300 font-bold capitalize">
              {pathname.split('/').pop() || 'Dashboard'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {user?.unit && (
              <span className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Unit: {user.unit.unitName}
              </span>
            )}
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-md shadow-emerald-500/30" />
          </div>
        </header>

        {/* Content Page Slot */}
        <main className="p-8 flex-1 bg-slate-950">{children}</main>
      </div>

      {/* Handover Notification Modal Popup Overlay */}
      {pendingHandovers.length > 0 && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-amber-400">
              <span className="text-2xl">⚠️</span>
              <h3 className="font-bold text-white text-base">Serah Terima Tugas (Handover)</h3>
            </div>
            
            <p className="text-xs text-slate-400 leading-relaxed">
              Terdapat serah terima pengerjaan tugas tertunda dari shift sebelumnya untuk Anda. Harap tinjau catatan handover di bawah ini:
            </p>

            {pendingHandovers.map((h) => (
              <div key={h.handoverId} className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-2 text-left">
                <div>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Nama Tugas:</span>
                  <p className="text-xs font-bold text-white mt-0.5">{h.taskTitle}</p>
                </div>
                <div>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Diserahkan Oleh:</span>
                  <p className="text-xs text-slate-300 font-semibold mt-0.5">{h.fromUserName} ({h.targetShiftName})</p>
                </div>
                <div>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Catatan Handover:</span>
                  <p className="text-xs text-slate-400 leading-relaxed mt-1 italic font-medium">"{h.handoverNote}"</p>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => handleAcceptHandover(h.handoverId)}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md shadow-amber-500/10"
                  >
                    Terima & Kerjakan Tugas
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

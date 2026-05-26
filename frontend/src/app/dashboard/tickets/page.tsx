'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { requestWithAuth } from '@/lib/api';

interface Ticket {
  ticketId: string;
  ticketNumber: string;
  title: string;
  requesterName: string;
  status: string;
  priority: string;
  createdAt: string;
  unitName: string;
  serviceName: string;
}

export default function DashboardTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const data = await requestWithAuth('/api/tickets');
      setTickets(data);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat daftar tiket.');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'CRITICAL':
        return 'bg-red-950/40 text-red-400 border border-red-900/30';
      case 'HIGH':
        return 'bg-amber-950/40 text-amber-400 border border-amber-900/30';
      case 'MEDIUM':
        return 'bg-blue-950/40 text-blue-400 border border-blue-900/30';
      default:
        return 'bg-slate-950 text-slate-400 border border-slate-850';
    }
  };

  if (loading) return <div className="text-slate-400 text-sm">Memuat daftar tiket...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-white">Daftar Permintaan Tiket</h1>
          <p className="text-xs text-slate-500 mt-1">Daftar keluhan dan perbaikan yang masuk ke unit kerja Anda</p>
        </div>
        <button
          onClick={() => router.push('/tickets/create')}
          className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs transition-all shadow-md shadow-violet-500/10 flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Buat Tiket
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/30 text-red-400 text-sm">
          {error}
        </div>
      )}

      {tickets.length === 0 ? (
        <div className="p-12 rounded-2xl bg-slate-900/40 border border-slate-800 text-center space-y-2">
          <p className="text-sm text-slate-400 font-semibold">Tidak Ada Tiket Terdaftar</p>
          <p className="text-xs text-slate-600">Saat ini tidak ada keluhan yang perlu diproses.</p>
        </div>
      ) : (
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider bg-slate-900/20">
                <th className="px-6 py-4">Nomor & Judul Tiket</th>
                <th className="px-6 py-4">Pemohon</th>
                <th className="px-6 py-4">Layanan</th>
                <th className="px-6 py-4">Prioritas</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Dibuat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850 text-sm text-slate-300">
              {tickets.map((t) => (
                <tr
                  key={t.ticketId}
                  onClick={() => router.push(`/dashboard/tickets/${t.ticketId}`)}
                  className="hover:bg-slate-900/20 transition-colors cursor-pointer"
                >
                  <td className="px-6 py-4">
                    <span className="text-[10px] font-bold text-violet-400 font-mono block">{t.ticketNumber}</span>
                    <span className="font-bold text-white mt-1 block">{t.title}</span>
                  </td>
                  <td className="px-6 py-4">{t.requesterName}</td>
                  <td className="px-6 py-4">
                    <div>{t.unitName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{t.serviceName}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${getPriorityBadge(t.priority)}`}>
                      {t.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded bg-slate-800 border border-slate-750 text-xs text-slate-300">
                      {t.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

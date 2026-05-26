'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { requestWithAuth } from '@/lib/api';

interface Ticket {
  ticketId: string;
  ticketNumber: string;
  title: string;
  status: string;
  priority: string;
  requesterName: string;
  unitName: string;
}

const COLUMNS = [
  { id: 'OPEN', label: 'Terbuka (Open)', color: 'border-blue-500/20 bg-blue-500/5' },
  { id: 'IN_PROGRESS', label: 'Diproses (In Progress)', color: 'border-amber-500/20 bg-amber-500/5' },
  { id: 'WAITING_REPLY', label: 'Menunggu Balasan', color: 'border-indigo-500/20 bg-indigo-500/5' },
  { id: 'RESOLVED', label: 'Selesai (Resolved)', color: 'border-emerald-500/20 bg-emerald-500/5' },
];

export default function KanbanBoardPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const data = await requestWithAuth('/api/tickets');
      setTickets(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (ticketId: string, nextStatus: string) => {
    try {
      await requestWithAuth(`/api/tickets/${ticketId}/status?status=${nextStatus}`, {
        method: 'PUT'
      });
      fetchTickets();
    } catch (err: any) {
      alert('Gagal memindahkan tiket: ' + err.message);
    }
  };

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'CRITICAL': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'HIGH': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'MEDIUM': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default: return 'bg-slate-800 text-slate-400 border-slate-700';
    }
  };

  if (loading) return <div className="text-slate-400 text-sm">Memuat papan Kanban...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-white">Kanban Board Tiket</h1>
          <p className="text-xs text-slate-500 mt-1">Pantau dan kelola progress tiket secara visual</p>
        </div>
        
        <button
          onClick={() => router.push('/dashboard/tickets')}
          className="px-4 py-2.5 rounded-xl border border-slate-850 hover:bg-slate-900 text-slate-300 font-semibold text-xs transition-all flex items-center gap-2"
        >
          View Table List
        </button>
      </div>

      {/* Board Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start h-[calc(100vh-220px)] overflow-x-auto pb-4">
        {COLUMNS.map(col => {
          const colTickets = tickets.filter(t => t.status === col.id);
          return (
            <div
              key={col.id}
              className={`p-4 rounded-2xl border flex flex-col h-full min-w-[250px] ${col.color}`}
            >
              {/* Column Header */}
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-300">{col.label}</h3>
                <span className="px-2 py-0.5 rounded-full bg-slate-950 border border-slate-850 text-[10px] font-bold text-slate-400">
                  {colTickets.length}
                </span>
              </div>

              {/* Cards List container */}
              <div className="space-y-3 overflow-y-auto flex-1 pr-1">
                {colTickets.length === 0 ? (
                  <div className="py-8 text-center text-slate-600 text-xs italic border border-dashed border-slate-850 rounded-xl">
                    Kosong
                  </div>
                ) : (
                  colTickets.map(t => (
                    <div
                      key={t.ticketId}
                      className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all shadow-md group relative cursor-pointer"
                      onClick={() => router.push(`/dashboard/tickets/${t.ticketId}`)}
                    >
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <span className="text-[9px] font-bold text-violet-400 font-mono">{t.ticketNumber}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold border ${getPriorityColor(t.priority)}`}>
                          {t.priority}
                        </span>
                      </div>
                      
                      <h4 className="font-bold text-white text-xs leading-snug truncate mb-1.5">{t.title}</h4>
                      <p className="text-[10px] text-slate-500">Unit: {t.unitName}</p>
                      
                      {/* Column shifter actions to make it touch & mouse friendly without complex drag libraries */}
                      <div className="mt-3 pt-3 border-t border-slate-850 flex justify-between items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[9px] text-slate-500">Pindahkan:</span>
                        <div className="flex gap-1">
                          {col.id !== 'OPEN' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const prevs = ['OPEN', 'IN_PROGRESS', 'WAITING_REPLY', 'RESOLVED'];
                                const prevIdx = prevs.indexOf(col.id) - 1;
                                handleStatusUpdate(t.ticketId, prevs[prevIdx]);
                              }}
                              className="p-1 rounded bg-slate-950 hover:bg-slate-850 border border-slate-800 text-[10px] font-bold text-slate-400"
                              title="Sebelumnya"
                            >
                              ◀
                            </button>
                          )}
                          {col.id !== 'RESOLVED' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const nexts = ['OPEN', 'IN_PROGRESS', 'WAITING_REPLY', 'RESOLVED'];
                                const nextIdx = nexts.indexOf(col.id) + 1;
                                handleStatusUpdate(t.ticketId, nexts[nextIdx]);
                              }}
                              className="p-1 rounded bg-slate-950 hover:bg-slate-850 border border-slate-800 text-[10px] font-bold text-slate-400"
                              title="Selanjutnya"
                            >
                              ▶
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}

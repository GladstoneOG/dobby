'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { requestWithAuth, UserResponse } from '@/lib/api';
import WYSIWYG from '@/components/wysiwyg';
import RatingForm from '@/components/RatingForm';

interface Comment {
  commentId: string;
  authorName: string;
  contentHtml: string;
  visibilityLevel: string;
  createdAt: string;
}

interface Ticket {
  ticketId: string;
  ticketNumber: string;
  title: string;
  descriptionHtml: string;
  unitName: string;
  serviceName: string;
  detailName?: string;
  requesterName: string;
  requesterEmail: string;
  status: string;
  priority: string;
  attachmentUrl?: string;
  createdAt: string;
}

export default function TicketDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: ticketId } = use(params);
  
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [visibilityLevel, setVisibilityLevel] = useState('public'); // public, internal, vendor_share
  const [loading, setLoading] = useState(true);
  const [commenting, setCommenting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserResponse | null>(null);
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setCurrentUser(JSON.parse(storedUser));
    }
    fetchData();
  }, [ticketId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ticketData, commentsData] = await Promise.all([
        requestWithAuth(`/api/tickets/${ticketId}`),
        requestWithAuth(`/api/tickets/${ticketId}/comments`),
      ]);

      setTicket(ticketData);
      setComments(commentsData);
    } catch (err: any) {
      alert('Gagal memuat detail tiket: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    setCommenting(true);
    try {
      await requestWithAuth(`/api/tickets/${ticketId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentHtml: newComment,
          visibilityLevel: visibilityLevel
        })
      });
      setNewComment('');
      fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setCommenting(false);
    }
  };

  const handleStatusChange = async (status: string) => {
    setUpdatingStatus(true);
    try {
      await requestWithAuth(`/api/tickets/${ticketId}/status?status=${status}`, {
        method: 'PUT'
      });
      fetchData();
    } catch (err: any) {
      alert('Gagal memperbarui status: ' + err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const isStaffOrAdmin = currentUser?.roles.some(role => 
    ['ADMIN', 'IT_STAFF', 'SUPER_ADMIN'].includes(role)
  );

  if (loading) return <div className="text-slate-400 text-sm">Memuat detail tiket...</div>;
  if (!ticket) return <div className="text-slate-400 text-sm">Tiket tidak ditemukan.</div>;

  return (
    <div className="space-y-8 max-w-6xl">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/40 p-6 rounded-2xl border border-slate-800">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400 font-mono">{ticket.ticketNumber}</span>
          <h1 className="text-2xl font-bold text-white mt-1">{ticket.title}</h1>
          <p className="text-xs text-slate-500 mt-1">Diajukan oleh {ticket.requesterName} ({ticket.requesterEmail}) pada {new Date(ticket.createdAt).toLocaleString()}</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Status badge & controller */}
          {isStaffOrAdmin ? (
            <select
              value={ticket.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={updatingStatus}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 outline-none focus:border-violet-500"
            >
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="WAITING_REPLY">WAITING_REPLY</option>
              <option value="ESCALATED">ESCALATED</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="CLOSED">CLOSED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          ) : (
            <span className="px-3 py-1.5 rounded-full bg-slate-950 border border-slate-850 text-xs font-bold text-slate-400">
              Status: {ticket.status}
            </span>
          )}

          <span className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase ${
            ticket.priority === 'CRITICAL' ? 'bg-red-950/40 text-red-400 border border-red-900/30' :
            ticket.priority === 'HIGH' ? 'bg-amber-950/40 text-amber-400 border border-amber-900/30' :
            ticket.priority === 'MEDIUM' ? 'bg-blue-950/40 text-blue-400 border border-blue-900/30' :
            'bg-slate-950 text-slate-400 border border-slate-850'
          }`}>
            {ticket.priority}
          </span>
        </div>
      </div>

      {/* Grid: Details vs Discussion Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Col 1: Details */}
        <div className="md:col-span-1 space-y-6">
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 space-y-4">
            <h3 className="font-bold text-sm text-white">Detail Tiket</h3>
            
            <div className="space-y-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Unit Penanggung Jawab</span>
              <p className="text-xs text-slate-300 font-semibold">{ticket.unitName}</p>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Kategori Layanan</span>
              <p className="text-xs text-slate-300 font-semibold">{ticket.serviceName}</p>
            </div>

            {ticket.detailName && (
              <div className="space-y-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Sub-Layanan</span>
                <p className="text-xs text-slate-300 font-semibold">{ticket.detailName}</p>
              </div>
            )}

            {ticket.attachmentUrl && (
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Lampiran Tambahan</span>
                <a
                  href={`http://localhost:8080${ticket.attachmentUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs text-violet-400 hover:text-violet-300 font-semibold truncate"
                >
                  📎 Download Attachment
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Col 2: Content prose */}
        <div className="md:col-span-2 space-y-6">
          
          {ticket.status === 'RESOLVED' && !isStaffOrAdmin && (
            <RatingForm
              ticketId={ticket.ticketId}
              onSuccess={() => {
                alert('Terima kasih! Penilaian Anda telah kami terima.');
                fetchData();
              }}
            />
          )}

          {/* Issue Description */}
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800">
            <h3 className="font-bold text-sm text-white mb-4 pb-2 border-b border-slate-800">Deskripsi Kendala</h3>
            <div
              className="text-sm text-slate-300 prose prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: ticket.descriptionHtml }}
            />
          </div>

          {/* Comment list */}
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-white">Diskusi & Kronologi</h3>
            
            <div className="space-y-4">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-500 italic">Belum ada kronologi komentar.</p>
              ) : (
                comments.map(c => {
                  const isInternal = c.visibilityLevel === 'internal';
                  return (
                    <div
                      key={c.commentId}
                      className={`p-4 rounded-xl border transition-all ${
                        isInternal
                          ? 'bg-rose-950/20 border-rose-900/30'
                          : 'bg-slate-900/20 border-slate-850'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-200">{c.authorName}</span>
                          {isInternal && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-[9px] font-bold text-rose-400 border border-rose-900/30">
                              Catatan Internal Staff
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500">{new Date(c.createdAt).toLocaleString()}</span>
                      </div>
                      <div
                        className="text-xs text-slate-300 prose prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: c.contentHtml }}
                      />
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Comment Form */}
          <form onSubmit={handlePostComment} className="space-y-4 pt-6 border-t border-slate-850">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-white">Tambah Komentar / Respons</h3>
              
              {/* Visibility selection for staff */}
              {isStaffOrAdmin && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Visibilitas:</span>
                  <select
                    value={visibilityLevel}
                    onChange={(e) => setVisibilityLevel(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 outline-none"
                  >
                    <option value="public">Publik (Dilihat Pemohon)</option>
                    <option value="internal">Internal (Hanya Staff Carolus)</option>
                    <option value="vendor_share">Share ke Vendor</option>
                  </select>
                </div>
              )}
            </div>

            <WYSIWYG value={newComment} onChange={setNewComment} placeholder="Tuliskan respons Anda di sini..." />
            
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={commenting}
                className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-md shadow-violet-500/10"
              >
                {commenting ? 'Mengirim...' : 'Kirim Respons'}
              </button>
            </div>
          </form>

        </div>
      </div>

    </div>
  );
}

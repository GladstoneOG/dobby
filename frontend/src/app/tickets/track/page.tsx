'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import WYSIWYG from '@/components/wysiwyg';
import RatingForm from '@/components/RatingForm';

interface Comment {
  commentId: string;
  authorName: string;
  contentHtml: string;
  createdAt: string;
}

interface Ticket {
  ticketId: string;
  ticketNumber: string;
  title: string;
  descriptionHtml: string;
  unitName: string;
  serviceName: string;
  status: string;
  priority: string;
  attachmentUrl?: string;
  createdAt: string;
}

function TrackTicketContent() {
  const searchParams = useSearchParams();
  const ticketNumber = searchParams.get('number') || '';
  const guestToken = searchParams.get('token') || '';

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [commenting, setCommenting] = useState(false);

  useEffect(() => {
    if (ticketNumber && guestToken) {
      fetchData();
    }
  }, [ticketNumber, guestToken]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`http://localhost:8080/api/guest/tickets/track?number=${ticketNumber}&token=${guestToken}`);
      if (!res.ok) throw new Error('Ticket not found or access token invalid');
      const ticketData = await res.json();
      setTicket(ticketData);

      // Load comments
      const commentRes = await fetch(`http://localhost:8080/api/guest/tickets/${ticketData.ticketId}/comments?token=${guestToken}`);
      if (commentRes.ok) {
        const commentsData = await commentRes.json();
        setComments(commentsData);
      }
    } catch (err) {
      alert('Gagal melacak tiket. Pastikan nomor tiket dan token Anda valid.');
    } finally {
      setLoading(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;

    setCommenting(true);
    try {
      const res = await fetch(`http://localhost:8080/api/guest/tickets/${ticket.ticketId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentHtml: newComment,
          guestToken: guestToken
        })
      });

      if (!res.ok) throw new Error('Failed to post comment');
      setNewComment('');
      fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setCommenting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 font-sans">
        <p className="text-sm text-slate-400">Memuat status pelacakan tiket...</p>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 font-sans p-6 text-center">
        <div className="max-w-md space-y-4">
          <h1 className="text-xl font-bold text-white">Tiket Tidak Ditemukan</h1>
          <p className="text-xs text-slate-400">Pastikan URL tracking yang Anda miliki sudah lengkap dan tepat.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6 md:p-12 flex justify-center">
      <div className="w-full max-w-4xl space-y-8">
        
        {/* Ticket Header & Status Card */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400 font-mono">{ticket.ticketNumber}</span>
            <h1 className="text-2xl font-bold text-white mt-1">{ticket.title}</h1>
            <p className="text-xs text-slate-500 mt-1">Diajukan pada {new Date(ticket.createdAt).toLocaleString()}</p>
          </div>

          <div className="flex gap-2">
            <span className="px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs font-bold text-slate-400 uppercase">
              {ticket.status}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
              ticket.priority === 'CRITICAL' ? 'bg-red-950/40 text-red-400 border border-red-900/30' :
              ticket.priority === 'HIGH' ? 'bg-amber-950/40 text-amber-400 border border-amber-900/30' :
              ticket.priority === 'MEDIUM' ? 'bg-blue-950/40 text-blue-400 border border-blue-900/30' :
              'bg-slate-950 text-slate-400 border border-slate-850'
            }`}>
              {ticket.priority}
            </span>
          </div>
        </div>

        {/* Grid Layout: Ticket Detail vs Comment Board */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Col 1: Details */}
          <div className="md:col-span-1 space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 space-y-4">
              <h3 className="font-bold text-sm text-white">Detail Permintaan</h3>
              
              <div className="space-y-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Unit Terkait</span>
                <p className="text-xs text-slate-300 font-semibold">{ticket.unitName}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Layanan</span>
                <p className="text-xs text-slate-300 font-semibold">{ticket.serviceName}</p>
              </div>

              {ticket.attachmentUrl && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">File Lampiran</span>
                  <a
                    href={`http://localhost:8080${ticket.attachmentUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs text-violet-400 hover:text-violet-300 font-semibold truncate"
                  >
                    📎 Download Lampiran
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Col 2: Comments & Chat timeline */}
          <div className="md:col-span-2 space-y-6">
            
            {ticket.status === 'RESOLVED' && (
              <RatingForm
                ticketId={ticket.ticketId}
                guestToken={guestToken}
                onSuccess={() => {
                  alert('Terima kasih! Penilaian Anda telah kami terima.');
                  fetchData();
                }}
              />
            )}

            {/* Ticket Issue Description HTML */}
            <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800">
              <h3 className="font-bold text-sm text-white mb-4 pb-2 border-b border-slate-800">Deskripsi Masalah</h3>
              <div
                className="text-sm text-slate-300 prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: ticket.descriptionHtml }}
              />
            </div>

            {/* Comment Timeline list */}
            <div className="space-y-4">
              <h3 className="font-bold text-sm text-white">Kronologi Diskusi & Update</h3>
              
              <div className="space-y-4">
                {comments.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Belum ada tanggapan atau kronologi komentar.</p>
                ) : (
                  comments.map(c => (
                    <div key={c.commentId} className="p-4 rounded-xl bg-slate-900/20 border border-slate-850 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-200">{c.authorName}</span>
                        <span className="text-[10px] text-slate-500">{new Date(c.createdAt).toLocaleString()}</span>
                      </div>
                      <div
                        className="text-xs text-slate-400 prose prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: c.contentHtml }}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* New Comment WYSIWYG Form */}
            <form onSubmit={handlePostComment} className="space-y-4 pt-4 border-t border-slate-850">
              <h3 className="font-bold text-sm text-white">Tambahkan Tanggapan</h3>
              <WYSIWYG value={newComment} onChange={setNewComment} placeholder="Tulis tanggapan atau informasi tambahan di sini..." />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={commenting}
                  className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-md shadow-violet-500/10"
                >
                  {commenting ? 'Mengirim...' : 'Kirim Tanggapan'}
                </button>
              </div>
            </form>

          </div>
        </div>

      </div>
    </div>
  );
}

export default function TrackTicketPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 font-sans"><p className="text-sm text-slate-400">Memuat status pelacakan...</p></div>}>
      <TrackTicketContent />
    </Suspense>
  );
}
